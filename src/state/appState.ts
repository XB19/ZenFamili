import { useSyncExternalStore } from 'react';

import * as MockData from '../data/mockData';
import {
  ALL_FUELS,
  accountKey,
  brandNames,
  cartTotal,
  isOpen,
  placeTitle,
  type Account,
  type Address,
  type AppNotification,
  type Brand,
  type CardOrder,
  type CardType,
  type Cart,
  type CartItem,
  type ChatMessage,
  type Complaint,
  type FoodOrder,
  type NotificationTarget,
  type Order,
  type PaymentChoice,
  type PaymentRequest,
  type Place,
  type Product,
  type ZenCard,
} from '../models';
import { money } from '../utils/format';
import { distanceKm } from '../utils/geo';

export const CARDS_TAB = 0;
export const STATIONS_TAB = 1;
export const HOME_TAB = 2;
export const ORDERS_TAB = 3;

/** Délais de la simulation du serveur, en millisecondes. */
const SIM = {
  cardPreparing: 10_000,
  cardReady: 25_000,
  cardWithdrawn: 85_000,
  foodAccepted: 6_000,
  foodPreparing: 15_000,
  foodOnTheWay: 30_000,
  foodDone: 55_000,
  shopReply: 4_000,
};

const QR_VALIDITY_MS = 5 * 60_000;
const MAX_PIN_ATTEMPTS = 3;

const ACCOUNTS_KEY = 'zenfamili.accounts';
const SESSION_KEY = 'zenfamili.session';

export type PinResult = 'ok' | 'wrong' | 'blocked';
export type QrPayResult =
  | { ok: true; ref: string; date: Date; balance: number }
  | { ok: false; reason: 'insufficient' | 'expired' | 'paid' | 'blocked' | 'wrongPin' };

/** Données d'un compte (côté serveur en production). */
interface Profile {
  account: Account;
  cards: ZenCard[];
  orders: Order[];
  foodOrders: FoodOrder[];
  cardOrders: CardOrder[];
  addresses: Address[];
  complaints: Complaint[];
  notifications: AppNotification[];
  cart: Cart | null;
}

function loadAccounts(): Account[] {
  try {
    const saved = JSON.parse(localStorage.getItem(ACCOUNTS_KEY) ?? '[]') as Account[];
    const demoKey = accountKey(MockData.demoAccount.dial, MockData.demoAccount.phone);
    return saved.some((a) => accountKey(a.dial, a.phone) === demoKey) ? saved : [{ ...MockData.demoAccount }, ...saved];
  } catch {
    return [{ ...MockData.demoAccount }];
  }
}

const randomDigits = (n: number) => Array.from({ length: n }, () => Math.floor(Math.random() * 10)).join('');

/** État en mémoire de l'application. Les actions simulent le serveur :
 * seuls les comptes et la session survivent au rechargement de la page. */
class AppState {
  private nextId = 1;
  private accounts: Account[] = loadAccounts();
  private profiles = new Map<string, Profile>();
  private profile: Profile | null = null;
  private paidQrCodes = new Set<string>();

  /** Dernier moyen de paiement validé ; par défaut Mixx depuis le numéro du compte. */
  private paymentChoice: PaymentChoice | null = null;
  pinLock = false;
  fingerprintLock = false;
  tab = HOME_TAB;

  private version = 0;
  private listeners = new Set<() => void>();

  constructor() {
    const session = localStorage.getItem(SESSION_KEY);
    const account = this.accounts.find((a) => accountKey(a.dial, a.phone) === session);
    if (account) this.profile = this.profileOf(account);
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getVersion = () => this.version;

  private changed() {
    this.version++;
    this.listeners.forEach((l) => l());
  }

  private id() {
    return this.nextId++;
  }

  private newRef() {
    return `ZH-${100000 + Math.floor(Math.random() * 900000)}`;
  }

  /** Profil du compte connecté : les onglets ne s'affichent qu'une fois connecté. */
  private get p(): Profile {
    if (!this.profile) throw new Error('Aucun compte connecté');
    return this.profile;
  }

  setTab(index: number) {
    this.tab = index;
    this.changed();
  }

  // ---------- Compte ----------

  get account(): Account | null {
    return this.profile?.account ?? null;
  }

  get userName() {
    const a = this.account;
    return a ? `${a.lastName} ${a.firstName}`.toUpperCase() : '';
  }

  private profileOf(account: Account): Profile {
    const key = accountKey(account.dial, account.phone);
    let profile = this.profiles.get(key);
    if (!profile) {
      const isDemo = key === accountKey(MockData.demoAccount.dial, MockData.demoAccount.phone);
      profile = {
        account,
        cards: isDemo ? [MockData.mainCard(this.id())] : [],
        orders: [],
        foodOrders: [],
        cardOrders: [],
        addresses: [],
        complaints: [],
        notifications: [],
        cart: null,
      };
      this.profiles.set(key, profile);
    }
    return profile;
  }

  private saveAccounts() {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(this.accounts));
  }

  private openSession(account: Account) {
    this.profile = this.profileOf(account);
    this.tab = HOME_TAB;
    localStorage.setItem(SESSION_KEY, accountKey(account.dial, account.phone));
    this.changed();
  }

  findAccount(dial: string, phone: string): Account | undefined {
    return this.accounts.find((a) => a.dial === dial && a.phone === phone);
  }

  login(dial: string, phone: string, password: string): boolean {
    const account = this.findAccount(dial, phone);
    if (!account || account.password !== password) return false;
    this.openSession(account);
    return true;
  }

  register(account: Omit<Account, 'certification'>) {
    const created: Account = { ...account, certification: 'none' };
    this.accounts.push(created);
    this.saveAccounts();
    this.openSession(created);
  }

  logout() {
    this.profile = null;
    this.paymentChoice = null;
    this.tab = HOME_TAB;
    localStorage.removeItem(SESSION_KEY);
    this.changed();
  }

  resetPassword(dial: string, phone: string, password: string) {
    const account = this.findAccount(dial, phone);
    if (!account) return;
    account.password = password;
    this.saveAccounts();
    this.changed();
  }

  updateAccount(values: Pick<Account, 'firstName' | 'lastName' | 'email' | 'dial' | 'phone'>) {
    const account = this.p.account;
    const oldKey = accountKey(account.dial, account.phone);
    Object.assign(account, values);
    const newKey = accountKey(account.dial, account.phone);
    if (newKey !== oldKey) {
      this.profiles.delete(oldKey);
      this.profiles.set(newKey, this.p);
      localStorage.setItem(SESSION_KEY, newKey);
    }
    this.saveAccounts();
    this.changed();
  }

  changePassword(current: string, next: string): boolean {
    if (this.p.account.password !== current) return false;
    this.p.account.password = next;
    this.saveAccounts();
    this.changed();
    return true;
  }

  deleteAccount(password: string): boolean {
    const account = this.p.account;
    if (account.password !== password) return false;
    this.accounts = this.accounts.filter((a) => a !== account);
    this.profiles.delete(accountKey(account.dial, account.phone));
    this.saveAccounts();
    this.logout();
    return true;
  }

  requestCertification() {
    this.p.account.certification = 'pending';
    this.saveAccounts();
    this.changed();
  }

  // ---------- Cartes ----------

  get cards(): ZenCard[] {
    return this.profile?.cards ?? [];
  }

  get primaryCard(): ZenCard | null {
    return this.cards.length === 0 ? null : this.cards[0];
  }

  findCard(id: number): ZenCard | undefined {
    return this.cards.find((c) => c.id === id);
  }

  get payment(): PaymentChoice {
    if (this.paymentChoice) return this.paymentChoice;
    const a = this.account;
    return { method: MockData.paymentMethods[0], dial: a?.dial ?? '+228', phone: a?.phone ?? '' };
  }

  setPayment(choice: PaymentChoice) {
    this.paymentChoice = choice;
    this.changed();
  }

  /** Vérifie le code PIN ; trois erreurs bloquent la carte. */
  verifyPin(card: ZenCard, pin: string): PinResult {
    if (card.blocked) return 'blocked';
    if (pin === card.pin) {
      card.pinAttempts = 0;
      return 'ok';
    }
    card.pinAttempts++;
    if (card.pinAttempts >= MAX_PIN_ATTEMPTS) card.blocked = true;
    this.changed();
    return card.blocked ? 'blocked' : 'wrong';
  }

  recharge(card: ZenCard, amount: number) {
    card.balance += amount;
    card.transactions.unshift({
      ref: this.newRef(),
      date: new Date(),
      place: this.payment.method.name.toUpperCase(),
      amount,
      balanceAfter: card.balance,
      kind: 'deposit',
    });
    this.pushNotification('Paiement mobile money confirmé', `Recharge de ${money(amount)} XOF sur votre ZenCard.`, { kind: 'history' });
  }

  /** Retourne `false` si le solde est insuffisant. */
  transfer(card: ZenCard, amount: number, target: string): boolean {
    if (amount > card.balance) return false;
    card.balance -= amount;
    card.transactions.unshift({
      ref: this.newRef(),
      date: new Date(),
      place: `CARTE ****${target}`,
      amount,
      balanceAfter: card.balance,
      kind: 'transferOut',
    });
    this.changed();
    return true;
  }

  private debit(card: ZenCard, amount: number, label: string, place: string, ref = this.newRef()) {
    card.balance -= amount;
    card.transactions.unshift({ ref, date: new Date(), place, amount, balanceAfter: card.balance, kind: 'purchase', label });
    return ref;
  }

  private refund(cardId: number, amount: number, label: string) {
    const card = this.findCard(cardId);
    if (!card) return;
    card.balance += amount;
    card.transactions.unshift({
      ref: this.newRef(),
      date: new Date(),
      place: 'ZENFAMILI',
      amount,
      balanceAfter: card.balance,
      kind: 'deposit',
      label,
    });
  }

  /** Retourne `false` si le solde est insuffisant. */
  purchase(args: {
    card: ZenCard;
    product: Product;
    quantity: number;
    unitPrice?: number;
    detail?: string;
    beneficiary?: string;
  }): boolean {
    const { card, product, quantity, beneficiary, detail } = args;
    const total = (args.unitPrice ?? product.price) * quantity;
    if (total > card.balance) return false;
    const ref = this.debit(card, total, product.name, 'ZENFAMILI');
    this.p.orders.unshift({
      ref,
      product,
      quantity,
      total,
      date: new Date(),
      cardNumber: card.number,
      beneficiary,
      detail,
    });
    this.changed();
    return true;
  }

  addCard(number: string) {
    this.p.cards.push(this.newCard(number, 0));
    this.changed();
  }

  private newCard(number: string, balance: number, owner = this.userName): ZenCard {
    return {
      id: this.id(),
      number,
      owner,
      expiry: '28/10/2031',
      balance,
      fuelType: ALL_FUELS,
      transactions: [],
      pin: MockData.DEMO_CARD_PIN,
      pinAttempts: 0,
      blocked: false,
    };
  }

  removeCard(card: ZenCard) {
    this.p.cards = this.p.cards.filter((c) => c !== card);
    this.changed();
  }

  setFuelType(card: ZenCard, fuel: string) {
    card.fuelType = fuel;
    this.changed();
  }

  // ---------- Commande de ZenCard ----------

  get cardOrders(): CardOrder[] {
    return this.profile?.cardOrders ?? [];
  }

  /** Commandes de carte pas encore retirées ni annulées. */
  get pendingCardOrders(): CardOrder[] {
    return this.cardOrders.filter((o) => o.status !== 'withdrawn' && o.status !== 'cancelled');
  }

  findCardOrder(ref: string) {
    return this.cardOrders.find((o) => o.ref === ref);
  }

  placeCardOrder(args: {
    type: CardType;
    holderName: string;
    holderPhone: string;
    idType: string;
    idNumber: string;
    pickup: Place;
    paidWith: string;
    paidFrom: string;
  }): CardOrder {
    const profile = this.p;
    const order: CardOrder = {
      ...args,
      ref: this.newRef(),
      date: new Date(),
      total: args.type.price + args.type.deposit,
      status: 'paid',
      history: { paid: new Date() },
      withdrawCode: randomDigits(6),
    };
    profile.cardOrders.unshift(order);
    this.pushNotification('Paiement mobile money confirmé', `Commande de votre ${args.type.name} payée.`, { kind: 'cardOrder', ref: order.ref });
    this.later(SIM.cardPreparing, () => this.advanceCardOrder(profile, order, 'preparing'));
    this.later(SIM.cardReady, () => this.advanceCardOrder(profile, order, 'ready'));
    this.later(SIM.cardWithdrawn, () => this.advanceCardOrder(profile, order, 'withdrawn'));
    return order;
  }

  private advanceCardOrder(profile: Profile, order: CardOrder, status: CardOrder['status']) {
    if (order.status === 'cancelled' || order.status === 'withdrawn') return;
    order.status = status;
    order.history[status] = new Date();
    const target: NotificationTarget = { kind: 'cardOrder', ref: order.ref };
    if (status === 'ready') {
      this.pushNotification('Carte prête au retrait', `Votre ZenCard vous attend à ${placeTitle(order.pickup)}.`, target, profile);
    } else if (status === 'withdrawn') {
      const card = this.newCard(`0100011100000000${randomDigits(4)}`, order.type.deposit, order.holderName.toUpperCase());
      if (order.type.deposit > 0) {
        card.transactions.unshift({
          ref: this.newRef(),
          date: new Date(),
          place: placeTitle(order.pickup).toUpperCase(),
          amount: order.type.deposit,
          balanceAfter: order.type.deposit,
          kind: 'deposit',
          label: 'Dépôt ZenCard Club',
        });
      }
      profile.cards.push(card);
      this.pushNotification('ZenCard retirée', 'Votre carte est liée à votre compte.', target, profile);
    } else {
      this.pushNotification('Commande de carte', 'Votre ZenCard est en préparation.', target, profile);
    }
    this.changed();
  }

  /** Possible tant que la carte n'est pas préparée. */
  cancelCardOrder(order: CardOrder): boolean {
    if (order.status !== 'paid') return false;
    order.status = 'cancelled';
    order.history.cancelled = new Date();
    this.changed();
    return true;
  }

  // ---------- Panier ----------

  get cart(): Cart | null {
    return this.profile?.cart ?? null;
  }

  addToCart(brand: Brand, product: Product, quantity: number, unitPrice: number, detail?: string) {
    const profile = this.p;
    if (!profile.cart || profile.cart.brand !== brand) profile.cart = { brand, items: [], note: '' };
    const same = product.freeAmount ? undefined : profile.cart.items.find((i) => i.product === product);
    if (same) same.quantity += quantity;
    else profile.cart.items.push({ id: this.id(), product, quantity, unitPrice, detail });
    this.changed();
  }

  setCartQuantity(item: CartItem, quantity: number) {
    const cart = this.p.cart;
    if (!cart) return;
    if (quantity <= 0) cart.items = cart.items.filter((i) => i !== item);
    else item.quantity = quantity;
    if (cart.items.length === 0) this.p.cart = null;
    this.changed();
  }

  setCartNote(note: string) {
    if (!this.p.cart) return;
    this.p.cart.note = note;
    this.changed();
  }

  clearCart() {
    this.p.cart = null;
    this.changed();
  }

  // ---------- Commandes Bonici / Daba ----------

  get foodOrders(): FoodOrder[] {
    return this.profile?.foodOrders ?? [];
  }

  get orders(): Order[] {
    return this.profile?.orders ?? [];
  }

  findFoodOrder(ref: string) {
    return this.foodOrders.find((o) => o.ref === ref);
  }

  /** Débite la carte et envoie la commande ; `null` si le solde est insuffisant. */
  placeFoodOrder(args: { card: ZenCard; shop: Place; mode: FoodOrder['mode']; address?: Address }): FoodOrder | null {
    const profile = this.p;
    const cart = profile.cart;
    if (!cart) return null;
    const { card, shop, mode, address } = args;
    const km = mode === 'delivery' && address ? distanceKm(shop, address) : shop.distanceKm;
    const { fee, etaMinutes } = MockData.deliveryEstimate(km, mode);
    const subtotal = cartTotal(cart);
    const total = subtotal + fee;
    if (total > card.balance) return null;
    const ref = this.debit(card, total, `Commande ${brandNames[cart.brand]}`, placeTitle(shop).toUpperCase());
    const order: FoodOrder = {
      ref,
      date: new Date(),
      brand: cart.brand,
      shop,
      items: cart.items,
      note: cart.note,
      mode,
      address,
      distanceKm: km,
      etaMinutes,
      fee,
      subtotal,
      total,
      cardId: card.id,
      cardNumber: card.number,
      status: 'sent',
      history: { sent: new Date() },
      messages: [],
    };
    profile.foodOrders.unshift(order);
    profile.cart = null;
    this.changed();

    if (!isOpen(shop)) {
      this.later(SIM.foodAccepted, () => this.refuseFoodOrder(profile, order, `${placeTitle(shop)} est fermé à cette heure.`));
      return order;
    }
    this.later(SIM.foodAccepted, () => this.advanceFoodOrder(profile, order, 'accepted'));
    this.later(SIM.foodPreparing, () => this.advanceFoodOrder(profile, order, 'preparing'));
    this.later(SIM.foodOnTheWay, () => this.advanceFoodOrder(profile, order, mode === 'delivery' ? 'delivering' : 'ready'));
    this.later(SIM.foodDone, () => this.advanceFoodOrder(profile, order, 'delivered'));
    return order;
  }

  private advanceFoodOrder(profile: Profile, order: FoodOrder, status: FoodOrder['status']) {
    if (order.status === 'cancelled' || order.status === 'refused') return;
    order.status = status;
    order.history[status] = new Date();
    if (status === 'accepted') {
      order.courier = MockData.couriers[Math.floor(Math.random() * MockData.couriers.length)];
      order.courierPhone = '';
    }
    this.pushNotification(`Commande ${brandNames[order.brand]}`, foodStatusLabel(order), { kind: 'foodOrder', ref: order.ref }, profile);
    this.changed();
  }

  private refuseFoodOrder(profile: Profile, order: FoodOrder, reason: string) {
    if (order.status !== 'sent') return;
    order.status = 'refused';
    order.history.refused = new Date();
    order.refusalReason = reason;
    this.refundIn(profile, order.cardId, order.total, `Remboursement ${order.ref}`);
    this.pushNotification(`Commande ${brandNames[order.brand]} refusée`, reason, { kind: 'foodOrder', ref: order.ref }, profile);
    this.changed();
  }

  private refundIn(profile: Profile, cardId: number, amount: number, label: string) {
    if (profile === this.profile) this.refund(cardId, amount, label);
    else {
      const card = profile.cards.find((c) => c.id === cardId);
      if (card) card.balance += amount;
    }
  }

  /** Possible tant que le restaurant n'a pas accepté la commande. */
  cancelFoodOrder(order: FoodOrder): boolean {
    if (order.status !== 'sent') return false;
    order.status = 'cancelled';
    order.history.cancelled = new Date();
    this.refund(order.cardId, order.total, `Remboursement ${order.ref}`);
    this.changed();
    return true;
  }

  sendMessage(order: FoodOrder, message: Pick<ChatMessage, 'text' | 'photo'>) {
    const profile = this.p;
    const first = !order.messages.some((m) => m.fromMe);
    order.messages.push({ id: this.id(), fromMe: true, date: new Date(), ...message });
    this.changed();
    if (!first) return;
    this.later(SIM.shopReply, () => {
      order.messages.push({
        id: this.id(),
        fromMe: false,
        date: new Date(),
        text: `Bonjour ! ${order.courier ?? placeTitle(order.shop)} ici : bien reçu, nous nous en occupons.`,
      });
      this.pushNotification('Nouveau message', `${placeTitle(order.shop)} vous a répondu.`, { kind: 'chat', ref: order.ref }, profile);
      this.changed();
    });
  }

  // ---------- Adresses ----------

  get addresses(): Address[] {
    return this.profile?.addresses ?? [];
  }

  get defaultAddress(): Address | undefined {
    return this.addresses.find((a) => a.isDefault) ?? this.addresses[0];
  }

  saveAddress(values: Omit<Address, 'id' | 'isDefault'>, existing?: Address): Address {
    const list = this.p.addresses;
    if (existing) {
      Object.assign(existing, values);
      this.changed();
      return existing;
    }
    const address: Address = { ...values, id: this.id(), isDefault: list.length === 0 };
    list.push(address);
    this.changed();
    return address;
  }

  removeAddress(address: Address) {
    const profile = this.p;
    profile.addresses = profile.addresses.filter((a) => a !== address);
    if (address.isDefault && profile.addresses.length > 0) profile.addresses[0].isDefault = true;
    this.changed();
  }

  setDefaultAddress(address: Address) {
    this.p.addresses.forEach((a) => (a.isDefault = a === address));
    this.changed();
  }

  // ---------- Paiement par QR ----------

  /** Lit le code d'une caisse (contenu du QR ou code de 8 caractères). */
  lookupPaymentRequest(raw: string): PaymentRequest | 'unknown' | 'paid' {
    const code = raw.trim().toUpperCase().replace(/^ZENPAY:/, '');
    const found = MockData.qrRequests.find((r) => r.code === code);
    if (!found) return 'unknown';
    if (this.paidQrCodes.has(code)) return 'paid';
    return {
      code,
      merchant: found.merchant,
      lines: found.lines,
      total: found.lines.reduce((n, l) => n + l.quantity * l.price, 0),
      expiresAt: new Date(Date.now() + QR_VALIDITY_MS),
    };
  }

  payQr(card: ZenCard, request: PaymentRequest): QrPayResult {
    if (card.blocked) return { ok: false, reason: 'blocked' };
    if (this.paidQrCodes.has(request.code)) return { ok: false, reason: 'paid' };
    if (Date.now() > request.expiresAt.getTime()) return { ok: false, reason: 'expired' };
    if (request.total > card.balance) return { ok: false, reason: 'insufficient' };
    const ref = this.debit(card, request.total, `Paiement QR · ${request.merchant}`, request.merchant.toUpperCase());
    this.paidQrCodes.add(request.code);
    this.pushNotification('Paiement QR réussi', `${money(request.total)} XOF payés à ${request.merchant}.`, { kind: 'history' });
    return { ok: true, ref, date: new Date(), balance: card.balance };
  }

  // ---------- Notifications ----------

  get notifications(): AppNotification[] {
    return this.profile?.notifications ?? [];
  }

  get unreadCount() {
    return this.notifications.filter((n) => !n.read).length;
  }

  pushNotification(title: string, body: string, target?: NotificationTarget, profile = this.profile) {
    profile?.notifications.unshift({ id: this.id(), date: new Date(), title, body, target, read: false });
    this.changed();
  }

  markNotificationsRead() {
    if (this.unreadCount === 0) return;
    this.notifications.forEach((n) => (n.read = true));
    this.changed();
  }

  // ---------- Divers ----------

  get complaints(): Complaint[] {
    return this.profile?.complaints ?? [];
  }

  addComplaint(complaint: Complaint) {
    this.p.complaints.unshift(complaint);
    this.changed();
  }

  setPinLock(value: boolean) {
    this.pinLock = value;
    this.changed();
  }

  setFingerprintLock(value: boolean) {
    this.fingerprintLock = value;
    this.changed();
  }

  private later(ms: number, action: () => void) {
    window.setTimeout(action, ms);
  }
}

export function foodStatusLabel(order: FoodOrder): string {
  switch (order.status) {
    case 'sent':
      return 'Commande envoyée';
    case 'accepted':
      return 'Commande acceptée';
    case 'preparing':
      return 'En préparation';
    case 'delivering':
      return 'En livraison';
    case 'ready':
      return 'Prête au retrait';
    case 'delivered':
      return order.mode === 'delivery' ? 'Livrée' : 'Retirée';
    case 'cancelled':
      return 'Annulée';
    case 'refused':
      return 'Refusée';
  }
}

export const appState = new AppState();
export type { AppState };

/** Abonne le composant à l'état : il se redessine à chaque changement. */
export function useAppState(): AppState {
  useSyncExternalStore(appState.subscribe, appState.getVersion);
  return appState;
}
