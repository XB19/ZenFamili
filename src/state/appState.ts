import { useSyncExternalStore } from 'react';

import { api, ApiError, hasToken, onSessionExpired, setToken } from '../api/client';
import { cardPerks, countries, paymentMethods, providerOf } from '../data/constants';
import {
  ALL_FUELS,
  type Account,
  type Address,
  type AppNotification,
  type Brand,
  type CardOrder,
  type CardOrderStatus,
  type CardType,
  type Cart,
  type CartItem,
  type Category,
  type Certification,
  type ChatMessage,
  type Complaint,
  type FoodOrder,
  type FoodOrderStatus,
  type NotificationTarget,
  type Order,
  type PaymentChoice,
  type PaymentRequest,
  type Place,
  type PlaceKind,
  type Product,
  type Transaction,
  type ZenCard,
  variantProduct,
} from '../models';
import { distanceKm } from '../utils/geo';
import { locate, userPosition } from '../utils/position';

export const CARDS_TAB = 0;
export const STATIONS_TAB = 1;
export const HOME_TAB = 2;
export const ORDERS_TAB = 3;

/** Rafraîchissement des données du compte (états des commandes, soldes, notifications). */
const POLL_MS = 10_000;

const PREFS_KEY = 'zenfamili.prefs';

export type QrPayResult =
  | { ok: true; ref: string; date: Date; balance: number }
  | { ok: false; reason: 'insufficient' | 'expired' | 'paid' | 'blocked' | 'wrongPin' | 'other'; message?: string };

/** Paiement mobile money en cours (écran « Paiement en attente »). */
export interface PendingPayment {
  id: number;
  status: 'waiting' | 'success' | 'failed' | 'expired';
  expiresAt: Date;
  failureReason?: string;
}

// ---------------------------------------------------------------- formes de l'API

type Json = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

const date = (v: unknown) => (v ? new Date(v as string) : undefined);
const img = (name: string) => (/^(https?:|data:|\/|assets\/)/.test(name) ? name : `assets/images/${name}`);

const placeKinds: Record<string, PlaceKind> = { OASIS: 'oasis', BONICI: 'bonici', DABA: 'daba', PDV: 'pos' };
const namePrefix: Record<PlaceKind, RegExp> = {
  oasis: /^oasis\s+/i,
  bonici: /^bonici\s+/i,
  daba: /^(point de vente\s+)?daba\s+/i,
  pos: /^point de vente\s+(zener\s*-\s*)?/i,
};

function toPlace(p: Json): Place {
  const kind = placeKinds[p.kind] ?? 'oasis';
  const hours = /(\d{1,2})\s*h\s*-\s*(\d{1,2})\s*h/i.exec(p.openingHours ?? '');
  const lat = Number(p.latitude);
  const lng = Number(p.longitude);
  return {
    id: String(p.id),
    kind,
    name: String(p.name).replace(namePrefix[kind], ''),
    city: [p.city, p.district].filter(Boolean).join(', '),
    address: p.address ?? [p.district, p.city].filter(Boolean).join(', '),
    distanceKm: distanceKm(userPosition(), { lat, lng }),
    lat,
    lng,
    phone: p.phone ?? '',
    opensAt: hours ? Number(hours[1]) : 0,
    closesAt: hours ? Number(hours[2]) : 24,
    hours: p.openingHours ?? undefined,
    whatsapp: p.whatsapp ?? undefined,
    contactName: p.contactName ?? undefined,
    takesOrders: !!p.takesOrders,
    delivers: !!p.delivers,
    cardPickup: !!p.cardPickup,
  };
}

function toProduct(p: Json): Product {
  return {
    id: Number(p.id),
    name: p.name,
    subtitle: p.subtitle ?? '',
    description: p.description ?? p.subtitle ?? '',
    price: Number(p.price),
    images: ((p.images ?? []) as string[]).map(img),
    unit: p.unit ?? undefined,
    freeAmount: !!p.variablePrice,
    variants: ((p.variants ?? []) as Json[]).length > 0
      ? (p.variants as Json[]).map((v) => ({ id: Number(v.id), label: v.label, price: Number(v.price) }))
      : undefined,
  };
}

/** « +22890000001 » → indicatif et numéro local. */
function splitPhone(full: string): { dial: string; phone: string } {
  const c = countries.find((x) => full.startsWith(x.dial));
  return c ? { dial: c.dial, phone: full.slice(c.dial.length) } : { dial: '+228', phone: full.replace(/^\+/, '') };
}

const cardOrderStatuses: Record<string, CardOrderStatus> = {
  A_PAYER: 'unpaid',
  PAYEE: 'paid',
  EN_PREPARATION: 'preparing',
  PRETE: 'ready',
  RETIREE: 'withdrawn',
  ANNULEE: 'cancelled',
};

const foodStatuses: Record<string, FoodOrderStatus> = {
  ENVOYEE: 'sent',
  ACCEPTEE: 'accepted',
  EN_PREPARATION: 'preparing',
  EN_LIVRAISON: 'delivering',
  PRETE: 'ready',
  LIVREE: 'delivered',
  RETIREE: 'delivered',
  REFUSEE: 'refused',
  ANNULEE: 'cancelled',
};

const paymentStatuses: Record<string, PendingPayment['status']> = {
  EN_ATTENTE: 'waiting',
  REUSSI: 'success',
  ECHOUE: 'failed',
  EXPIRE: 'expired',
  REMBOURSE: 'failed',
};

function toTransaction(m: Json): Transaction {
  const amount = Number(m.amount);
  const detail = (m.detail as string | null) ?? '';
  const credit = m.kind === 'RECHARGE' || (m.kind !== 'VENTE' && amount > 0);
  const kind: Transaction['kind'] = credit ? 'deposit' : /transfert/i.test(detail) ? 'transferOut' : 'purchase';
  return {
    ref: m.saleUuid ? `ZF-${String(m.saleUuid).slice(0, 8).toUpperCase()}` : `MV-${m.id}`,
    date: new Date(m.at),
    place: (m.station ?? (detail.startsWith('ZenFamili') ? 'ZENFAMILI' : 'ZENER')).toUpperCase(),
    amount: Math.abs(amount),
    balanceAfter: Number(m.balanceAfter),
    kind,
    label: detail ? detail.replace(/^ZenFamili · /, '') : undefined,
  };
}

/** Préférences gardées sur le téléphone : carburant par carte, verrouillage, certification, réclamations. */
interface Prefs {
  fuel: Record<string, string>;
  pinLock: boolean;
  fingerprintLock: boolean;
  certification: Record<number, Certification>;
  complaints: Record<number, (Omit<Complaint, 'date'> & { date: string })[]>;
  payment?: { methodId: string; dial: string; phone: string; cardLast4?: string };
}

function loadPrefs(): Prefs {
  const empty: Prefs = { fuel: {}, pinLock: false, fingerprintLock: false, certification: {}, complaints: {} };
  try {
    return { ...empty, ...(JSON.parse(localStorage.getItem(PREFS_KEY) ?? '{}') as Partial<Prefs>) };
  } catch {
    return empty;
  }
}

/** État de l'application : copie locale des données du backend ZenFamili (rafraîchie
 * régulièrement) ; les actions appellent l'API et lèvent une `ApiError` en cas de refus. */
class AppState {
  private prefs = loadPrefs();
  private me: Account | null = null;
  private data = {
    cards: [] as ZenCard[],
    orders: [] as Order[],
    foodOrders: [] as FoodOrder[],
    cardOrders: [] as CardOrder[],
    addresses: [] as Address[],
    notifications: [] as AppNotification[],
  };
  private messages = new Map<number, ChatMessage[]>();
  private cartState: Cart | null = null;
  private nextCartId = 1;
  private pollTimer = 0;

  /** Catalogue et lieux (publics). */
  categories: Category[] = [];
  places: Place[] = [];
  cardTypes: CardType[] = [];
  catalogError: string | null = null;
  /** Vrai tant que la session enregistrée n'est pas rechargée. */
  booting = hasToken();

  tab = HOME_TAB;

  private version = 0;
  private listeners = new Set<() => void>();

  constructor() {
    onSessionExpired(() => this.clearSession());
    this.loadCatalog();
    locate(() => {
      this.places = this.places.map((p) => ({ ...p, distanceKm: distanceKm(userPosition(), p) })).sort((a, b) => a.distanceKm - b.distanceKm);
      this.changed();
    });
    if (hasToken()) {
      this.refreshAll()
        .catch(() => undefined)
        .finally(() => {
          this.booting = false;
          this.changed();
        });
    }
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

  private savePrefs() {
    localStorage.setItem(PREFS_KEY, JSON.stringify(this.prefs));
  }

  setTab(index: number) {
    this.tab = index;
    this.changed();
  }

  // ---------- Catalogue et lieux ----------

  /** Catalogue complet (catégories, sous-catégories, produits), lieux et types de carte. */
  async loadCatalog() {
    try {
      const [top, places] = await Promise.all([api<Json[]>('/catalog/categories', { auth: false }), api<Json[]>('/places', { auth: false })]);
      const details = await Promise.all(top.map((c) => api<Json>(`/catalog/categories/${encodeURIComponent(c.code)}`, { auth: false })));
      const subDetails = await Promise.all(
        details.map((d) =>
          Promise.all((d.subcategories as Json[]).map((s) => api<Json>(`/catalog/categories/${encodeURIComponent(s.code)}`, { auth: false }))),
        ),
      );
      this.categories = details.map((d, i) => {
        const brand = d.placeKind === 'BONICI' ? 'bonici' : d.placeKind === 'DABA' ? 'daba' : undefined;
        const subs = subDetails[i].map((s) => ({
          code: s.code,
          title: s.name,
          subtitle: s.subtitle ?? '',
          icon: s.image ? img(s.image) : undefined,
          products: (s.items as Json[]).map(toProduct),
        }));
        return {
          code: d.code,
          title: d.name,
          subtitle: d.subtitle ?? '',
          icon: d.image ? img(d.image) : undefined,
          products: (d.items as Json[]).map(toProduct),
          subcategories: subs.length > 0 ? subs : undefined,
          brand,
          cardOrder: d.flow === 'CARTE' || undefined,
        } as Category;
      });
      this.places = places.map(toPlace).sort((a, b) => a.distanceKm - b.distanceKm);
      this.catalogError = null;
    } catch (e) {
      this.catalogError = (e as Error).message;
    }
    this.changed();
  }

  placesOf(kind: PlaceKind) {
    return this.places.filter((p) => p.kind === kind);
  }

  findPlace(id: unknown) {
    return this.places.find((p) => p.id === String(id));
  }

  /** Types de carte en vente (prix et dépôt du Station Manager). */
  async loadCardTypes(): Promise<CardType[]> {
    const types = await api<Json[]>('/card-orders/types');
    this.cardTypes = types.map((t) => ({
      id: t.code,
      name: `ZenCard ${t.label}`,
      price: Number(t.price),
      deposit: Number(t.deposit ?? 0),
      perks: cardPerks[t.code] ?? [],
    }));
    this.changed();
    return this.cardTypes;
  }

  // ---------- Compte ----------

  get account(): Account | null {
    return this.me;
  }

  get userName() {
    const a = this.account;
    return a ? `${a.lastName} ${a.firstName}`.toUpperCase() : '';
  }

  private setAccount(a: Json) {
    const { dial, phone } = splitPhone(a.phone);
    this.me = {
      id: Number(a.id),
      firstName: a.firstName,
      lastName: a.lastName,
      dial,
      phone,
      email: a.email ?? '',
      certification: this.prefs.certification[Number(a.id)] ?? 'none',
    };
  }

  private async openSession(r: Json) {
    setToken(r.token);
    this.setAccount(r.account);
    this.tab = HOME_TAB;
    this.changed();
    await this.refreshAll().catch(() => undefined);
  }

  private clearSession() {
    setToken(null);
    window.clearInterval(this.pollTimer);
    this.me = null;
    this.data = { cards: [], orders: [], foodOrders: [], cardOrders: [], addresses: [], notifications: [] };
    this.messages.clear();
    this.cartState = null;
    this.tab = HOME_TAB;
    this.changed();
  }

  async login(dial: string, phone: string, password: string) {
    await this.openSession(await api<Json>('/auth/login', { body: { phone: `${dial}${phone}`, password } }));
  }

  /** Inscription : le compte est créé puis le code SMS envoyé ; `devCode` en test seulement. */
  async register(values: { firstName: string; lastName: string; dial: string; phone: string; email: string; password: string }) {
    const r = await api<Json>('/auth/register', {
      body: { firstName: values.firstName, lastName: values.lastName, phone: `${values.dial}${values.phone}`, email: values.email || null, password: values.password },
    });
    return r.devCode as string | undefined;
  }

  async resendCode(dial: string, phone: string) {
    const r = await api<Json>('/auth/resend', { body: { phone: `${dial}${phone}` } });
    return r.devCode as string | undefined;
  }

  async verifyRegistration(dial: string, phone: string, code: string) {
    await this.openSession(await api<Json>('/auth/verify', { body: { phone: `${dial}${phone}`, code } }));
  }

  async forgotPassword(dial: string, phone: string) {
    const r = await api<Json>('/auth/password/forgot', { body: { phone: `${dial}${phone}` } });
    return r.devCode as string | undefined;
  }

  async resetPassword(dial: string, phone: string, code: string, password: string) {
    await api('/auth/password/reset', { body: { phone: `${dial}${phone}`, code, password } });
  }

  logout() {
    this.clearSession();
  }

  /** Nom, prénom, email (le numéro de téléphone ne se change pas encore depuis l'application). */
  async updateAccount(values: Pick<Account, 'firstName' | 'lastName' | 'email'>) {
    this.setAccount(await api<Json>('/me', { method: 'PUT', body: { ...values, email: values.email || null } }));
    this.changed();
  }

  async changePassword(current: string, next: string) {
    await api('/me/password', { body: { current, password: next } });
  }

  async deleteAccount(password: string) {
    await api('/me', { method: 'DELETE', body: { password } });
    this.clearSession();
  }

  /** Demande de certification : gardée sur le téléphone (pas encore d'API). */
  requestCertification() {
    if (!this.me) return;
    this.me.certification = 'pending';
    this.prefs.certification[this.me.id] = 'pending';
    this.savePrefs();
    this.changed();
  }

  // ---------- Rafraîchissement ----------

  /** Recharge toutes les données du compte et lance le rafraîchissement régulier. */
  async refreshAll() {
    this.setAccount(await api<Json>('/me'));
    if (this.cardTypes.length === 0) await this.loadCardTypes().catch(() => undefined);
    // Les notifications pointent vers les commandes : chargées après elles.
    await Promise.all([this.refreshCards(), this.refreshOrders(), this.refreshCardOrders(), this.refreshAddresses()]);
    await this.refreshNotifications();
    window.clearInterval(this.pollTimer);
    this.pollTimer = window.setInterval(() => {
      if (!this.me || !navigator.onLine) return;
      Promise.all([this.refreshCards(), this.refreshOrders(), this.refreshCardOrders()])
        .then(() => this.refreshNotifications())
        .catch(() => undefined);
    }, POLL_MS);
  }

  async refreshCards() {
    const linked = await api<Json[]>('/cards');
    const previous = new Map(this.data.cards.map((c) => [c.id, c]));
    this.data.cards = await Promise.all(
      linked.map(async (l) => {
        const c = (l.card ?? {}) as Json;
        const number = String(l.cardNumber);
        let transactions = previous.get(Number(l.id))?.transactions ?? [];
        const balance = Number(c.balance ?? 0);
        // L'historique n'est relu que lorsque le solde a changé.
        if (l.card && (previous.get(Number(l.id))?.balance !== balance || transactions.length === 0)) {
          const detail = await api<Json>(`/cards/${l.id}?limit=100`).catch(() => null);
          if (detail) transactions = (detail.movements as Json[]).map(toTransaction);
        }
        return {
          id: Number(l.id),
          number,
          owner: String(c.holderName ?? l.label ?? this.userName).toUpperCase(),
          expiry: c.expiresOn ? String(c.expiresOn).split('-').reverse().join('/') : '',
          balance,
          fuelType: this.prefs.fuel[number] ?? ALL_FUELS,
          transactions,
          blocked: c.status === 'BLOQUEE',
          typeLabel: c.typeLabel ?? undefined,
          statusLabel: l.card ? c.statusLabel : (l.error ?? 'Indisponible'),
          pinSet: c.pinSet !== false,
        } satisfies ZenCard;
      }),
    );
    this.changed();
  }

  private async refreshOrders() {
    const list = await api<Json[]>('/orders');
    const full = await Promise.all(list.slice(0, 40).map((o) => api<Json>(`/orders/${o.id}`)));
    this.data.orders = full.filter((o) => o.kind === 'ACHAT').map((o) => this.toOrder(o));
    this.data.foodOrders = full.filter((o) => o.kind === 'REPAS').map((o) => this.toFoodOrder(o));
    this.changed();
  }

  private productById(id: number): Product | undefined {
    for (const c of this.categories) {
      for (const p of [...c.products, ...(c.subcategories ?? []).flatMap((s) => s.products)]) {
        if (p.id === id) return p;
        const v = p.variants?.find((x) => x.id === id);
        if (v) return variantProduct(p, v);
      }
    }
    return undefined;
  }

  private itemProduct(i: Json): Product {
    return this.productById(Number(i.productId)) ?? { id: Number(i.productId), name: i.name, subtitle: '', description: '', price: Number(i.unitPrice), images: [] };
  }

  private toOrder(o: Json): Order {
    const item = ((o.items as Json[]) ?? [])[0] ?? {};
    return {
      id: Number(o.id),
      ref: o.ref,
      product: this.itemProduct(item),
      quantity: Number(item.quantity ?? 1),
      total: Number(o.total),
      date: new Date(o.createdAt),
      cardNumber: o.cardNumber ?? '',
      beneficiary: o.beneficiary ?? undefined,
      detail: item.note ?? o.note ?? undefined,
    };
  }

  private toFoodOrder(o: Json): FoodOrder {
    const kind = placeKinds[o.placeKind] ?? 'bonici';
    const shop =
      this.findPlace(o.placeId) ??
      toPlace({ id: o.placeId, kind: o.placeKind, name: o.placeName, phone: o.placePhone, whatsapp: o.placeWhatsapp, latitude: o.placeLatitude, longitude: o.placeLongitude });
    const history: FoodOrder['history'] = {};
    for (const h of (o.history as Json[]) ?? []) {
      const s = foodStatuses[h.status];
      if (s) history[s] = new Date(h.at);
    }
    const accepted = o.status !== 'ENVOYEE' && o.status !== 'REFUSEE' && o.status !== 'ANNULEE';
    return {
      id: Number(o.id),
      ref: o.ref,
      date: new Date(o.createdAt),
      brand: (kind === 'daba' ? 'daba' : 'bonici') as Brand,
      shop,
      items: ((o.items as Json[]) ?? []).map((i) => ({
        id: Number(i.id),
        product: this.itemProduct(i),
        quantity: Number(i.quantity),
        unitPrice: Number(i.unitPrice),
        detail: i.note ?? undefined,
      })),
      note: o.note ?? '',
      mode: o.mode === 'LIVRAISON' ? 'delivery' : 'pickup',
      address:
        o.mode === 'LIVRAISON'
          ? {
              id: 0,
              name: o.addressLabel ?? 'Adresse de livraison',
              district: o.district ?? '',
              landmark: o.landmark ?? '',
              phone: o.deliveryPhone ?? '',
              lat: Number(o.latitude),
              lng: Number(o.longitude),
              isDefault: false,
            }
          : undefined,
      distanceKm: o.distanceKm == null ? shop.distanceKm : Number(o.distanceKm),
      etaMinutes: Number(o.etaMinutes ?? 0),
      fee: Number(o.deliveryFee ?? 0),
      subtotal: Number(o.itemsTotal),
      total: Number(o.total),
      cardId: this.data.cards.find((c) => c.number === o.cardNumber)?.id ?? 0,
      cardNumber: o.cardNumber ?? '',
      status: foodStatuses[o.status] ?? 'sent',
      history,
      courier: accepted ? (o.placeContact ?? undefined) : undefined,
      courierPhone: accepted ? (o.placeWhatsapp ?? o.placePhone ?? undefined) : undefined,
      refusalReason: o.status === 'REFUSEE' || o.status === 'ANNULEE' ? (o.statusReason ?? undefined) : undefined,
      messages: this.messages.get(Number(o.id)) ?? [],
    };
  }

  private async refreshCardOrders() {
    const list = await api<Json[]>('/card-orders');
    const payments = new Map(this.data.cardOrders.map((o) => [o.id, [o.paidWith, o.paidFrom]]));
    this.data.cardOrders = await Promise.all(
      list.map(async (o) => {
        let paid = payments.get(Number(o.id));
        if (!paid && o.paymentId) {
          const p = await api<Json>(`/payments/${o.paymentId}`).catch(() => null);
          paid = p ? [p.providerLabel, p.phone] : ['', ''];
        }
        return this.toCardOrder(o, paid ?? ['', '']);
      }),
    );
    this.changed();
  }

  private toCardOrder(o: Json, [paidWith, paidFrom]: string[]): CardOrder {
    const type = this.cardTypes.find((t) => t.id === o.cardType);
    const pickup =
      this.findPlace(o.placeId) ??
      toPlace({ id: o.placeId, kind: 'OASIS', name: o.placeName, city: o.placeCity, district: o.placeDistrict, latitude: o.placeLatitude, longitude: o.placeLongitude, phone: o.placePhone, openingHours: o.placeHours });
    return {
      id: Number(o.id),
      ref: o.ref,
      date: new Date(o.createdAt),
      type: type ?? { id: o.cardType, name: `ZenCard ${String(o.cardType).charAt(0)}${String(o.cardType).slice(1).toLowerCase()}`, price: Number(o.price), deposit: Number(o.deposit), perks: [] },
      holderName: o.holderName,
      holderPhone: o.holderPhone,
      idType: o.idDocType,
      idNumber: o.idDocNumber,
      pickup,
      total: Number(o.total),
      paidWith,
      paidFrom,
      status: cardOrderStatuses[o.status] ?? 'paid',
      history: {
        paid: date(o.paidAt),
        ready: date(o.readyAt),
        withdrawn: date(o.pickedUpAt),
        cancelled: date(o.cancelledAt),
        ...(o.status === 'EN_PREPARATION' || o.readyAt ? { preparing: date(o.readyAt) ?? new Date(o.paidAt ?? o.createdAt) } : {}),
      },
      withdrawCode: o.pickupCode ?? '',
      withdrawQr: o.pickupQr ?? undefined,
      cancelReason: o.cancelReason ?? undefined,
    };
  }

  private async refreshAddresses() {
    const list = await api<Json[]>('/addresses');
    this.data.addresses = list.map((a) => ({
      id: Number(a.id),
      name: a.label,
      district: a.district ?? '',
      landmark: a.landmark ?? '',
      phone: a.phone ?? '',
      lat: Number(a.latitude),
      lng: Number(a.longitude),
      isDefault: !!a.isDefault,
    }));
    this.changed();
  }

  private target(link: string | null): NotificationTarget | undefined {
    const m = /^([a-z-]+)\/(\d+)$/.exec(link ?? '');
    if (!m) return link ? { kind: 'history' } : undefined;
    const id = Number(m[2]);
    if (m[1] === 'orders') {
      const food = this.data.foodOrders.find((o) => o.id === id);
      return food ? { kind: 'foodOrder', ref: food.ref } : undefined;
    }
    if (m[1] === 'card-orders') {
      const order = this.data.cardOrders.find((o) => o.id === id);
      return order ? { kind: 'cardOrder', ref: order.ref } : undefined;
    }
    return { kind: 'history' };
  }

  private async refreshNotifications() {
    const r = await api<Json>('/notifications?size=100');
    this.data.notifications = (r.items as Json[]).map((n) => ({
      id: Number(n.id),
      date: new Date(n.createdAt),
      title: n.title,
      body: n.body ?? '',
      target: this.target(n.link),
      read: n.readAt != null,
    }));
    this.changed();
  }

  // ---------- Cartes ----------

  get cards(): ZenCard[] {
    return this.data.cards;
  }

  get primaryCard(): ZenCard | null {
    return this.cards.length === 0 ? null : this.cards[0];
  }

  findCard(id: number): ZenCard | undefined {
    return this.cards.find((c) => c.id === id);
  }

  get payment(): PaymentChoice {
    const saved = this.prefs.payment;
    const method = paymentMethods.find((m) => m.id === saved?.methodId);
    if (saved && method) return { method, dial: saved.dial, phone: saved.phone, cardLast4: saved.cardLast4 };
    const a = this.account;
    return { method: paymentMethods[0], dial: a?.dial ?? '+228', phone: a?.phone ?? '' };
  }

  setPayment(choice: PaymentChoice) {
    this.prefs.payment = { methodId: choice.method.id, dial: choice.dial, phone: choice.phone, cardLast4: choice.cardLast4 };
    this.savePrefs();
    this.changed();
  }

  /** Numéro qui paie, pour l'API (la carte bancaire est simulée par le même fournisseur). */
  private payer(choice: PaymentChoice) {
    return { provider: providerOf(choice.method), phone: `${choice.dial}${choice.phone}` };
  }

  /** Recharge par mobile money : renvoie le paiement à suivre ; la carte est créditée à sa confirmation. */
  async recharge(card: ZenCard, amount: number, choice: PaymentChoice): Promise<number> {
    const p = await api<Json>(`/cards/${card.id}/recharge`, { body: { amount, ...this.payer(choice) } });
    return Number(p.id);
  }

  async paymentStatus(id: number): Promise<PendingPayment> {
    const p = await api<Json>(`/payments/${id}`);
    return { id, status: paymentStatuses[p.status] ?? 'waiting', expiresAt: new Date(p.expiresAt), failureReason: p.failureReason ?? undefined };
  }

  /** Le transfert entre cartes n'a pas encore d'API. */
  async transfer(_card: ZenCard, _amount: number, _target: string): Promise<void> {
    throw new ApiError(501, 'INDISPONIBLE', "Le transfert entre cartes n'est pas encore disponible dans l'application.");
  }

  /** Achat du catalogue payé par carte (PIN vérifié par le serveur). */
  async purchase(args: { card: ZenCard; product: Product; quantity: number; unitPrice?: number; detail?: string; beneficiary?: string; pin: string }) {
    const { card, product, quantity, pin } = args;
    const o = await api<Json>('/orders/purchase', {
      body: {
        productId: product.id,
        quantity,
        amount: product.freeAmount ? args.unitPrice : undefined,
        cardId: card.id,
        pin,
        beneficiary: args.beneficiary,
        note: args.detail,
      },
    });
    this.data.orders.unshift(this.toOrder(o));
    this.changed();
    this.refreshCards().catch(() => undefined);
  }

  /** Lie une carte au compte : numéro et code PIN vérifiés au Station Manager. */
  async addCard(number: string, pin: string) {
    await api('/cards', { body: { number, pin } });
    await this.refreshCards();
  }

  async removeCard(card: ZenCard) {
    await api(`/cards/${card.id}`, { method: 'DELETE' });
    this.data.cards = this.data.cards.filter((c) => c.id !== card.id);
    this.changed();
  }

  /** Choix du code PIN d'une carte remise sans PIN, ou changement (avec l'ancien). */
  async setCardPin(card: ZenCard, pin: string, currentPin?: string) {
    await api(`/cards/${card.id}/pin`, { body: { pin, currentPin } });
    await this.refreshCards();
  }

  setFuelType(card: ZenCard, fuel: string) {
    card.fuelType = fuel;
    this.prefs.fuel[card.number] = fuel;
    this.savePrefs();
    this.changed();
  }

  // ---------- Commande de ZenCard ----------

  get cardOrders(): CardOrder[] {
    return this.data.cardOrders;
  }

  /** Commandes de carte pas encore retirées ni annulées. */
  get pendingCardOrders(): CardOrder[] {
    return this.cardOrders.filter((o) => o.status !== 'withdrawn' && o.status !== 'cancelled' && o.status !== 'unpaid');
  }

  findCardOrder(ref: string) {
    return this.cardOrders.find((o) => o.ref === ref);
  }

  /** Crée la commande et lance son paiement mobile money ; renvoie la commande et le paiement à suivre. */
  async placeCardOrder(args: {
    type: CardType;
    holderName: string;
    holderPhone: string;
    idType: string;
    idNumber: string;
    pickup: Place;
    payment: PaymentChoice;
  }): Promise<{ orderId: number; ref: string; paymentId: number }> {
    const r = await api<Json>('/card-orders', {
      body: {
        typeCode: args.type.id,
        holderName: args.holderName,
        holderPhone: args.holderPhone,
        idDocType: args.idType,
        idDocNumber: args.idNumber,
        pickupPlaceId: Number(args.pickup.id),
        ...this.payer(args.payment),
      },
    });
    return { orderId: Number(r.order.id), ref: r.order.ref, paymentId: Number(r.payment.id) };
  }

  /** Nouveau paiement d'une commande dont le paiement a échoué ou expiré. */
  async payCardOrder(orderId: number, choice: PaymentChoice): Promise<number> {
    const r = await api<Json>(`/card-orders/${orderId}/pay`, { body: this.payer(choice) });
    return Number(r.payment.id);
  }

  async reloadCardOrders() {
    await this.refreshCardOrders();
  }

  /** Possible tant que la carte n'est pas préparée. */
  async cancelCardOrder(order: CardOrder) {
    await api(`/card-orders/${order.id}/cancel`, { body: {} });
    await this.refreshCardOrders();
  }

  // ---------- Panier (sur le téléphone) ----------

  get cart(): Cart | null {
    return this.cartState;
  }

  addToCart(brand: Brand, product: Product, quantity: number, unitPrice: number, detail?: string) {
    if (!this.cartState || this.cartState.brand !== brand) this.cartState = { brand, items: [], note: '' };
    const same = product.freeAmount ? undefined : this.cartState.items.find((i) => i.product.id === product.id);
    if (same) same.quantity += quantity;
    else this.cartState.items.push({ id: this.nextCartId++, product, quantity, unitPrice, detail });
    this.changed();
  }

  setCartQuantity(item: CartItem, quantity: number) {
    const cart = this.cartState;
    if (!cart) return;
    if (quantity <= 0) cart.items = cart.items.filter((i) => i !== item);
    else item.quantity = quantity;
    if (cart.items.length === 0) this.cartState = null;
    this.changed();
  }

  setCartNote(note: string) {
    if (!this.cartState) return;
    this.cartState.note = note;
    this.changed();
  }

  clearCart() {
    this.cartState = null;
    this.changed();
  }

  // ---------- Commandes Bonici / Daba ----------

  get foodOrders(): FoodOrder[] {
    return this.data.foodOrders;
  }

  get orders(): Order[] {
    return this.data.orders;
  }

  findFoodOrder(ref: string) {
    return this.foodOrders.find((o) => o.ref === ref);
  }

  private mealBody(shop: Place, mode: FoodOrder['mode'], address?: Address) {
    const cart = this.cartState;
    return {
      placeId: Number(shop.id),
      items: (cart?.items ?? []).map((i) => ({ productId: i.product.id, quantity: i.quantity, amount: i.product.freeAmount ? i.unitPrice : undefined, note: i.detail })),
      delivery:
        mode === 'delivery' && address
          ? address.id > 0
            ? { mode: 'LIVRAISON', addressId: address.id }
            : { mode: 'LIVRAISON', label: address.name, district: address.district, landmark: address.landmark, latitude: address.lat, longitude: address.lng, phone: address.phone }
          : { mode: 'RETRAIT' },
      note: cart?.note || undefined,
    };
  }

  /** Estimation du serveur : frais de livraison et délai selon la distance. */
  async quoteFoodOrder(shop: Place, mode: FoodOrder['mode'], address?: Address) {
    const q = await api<Json>('/orders/meal/quote', { body: this.mealBody(shop, mode, address) });
    return {
      fee: Number(q.deliveryFee),
      etaMinutes: Number(q.etaMinutes),
      distanceKm: q.distanceKm == null ? shop.distanceKm : Number(q.distanceKm),
      subtotal: Number(q.itemsTotal),
      total: Number(q.total),
      note: q.estimateNote as string,
    };
  }

  /** Débite la carte (PIN vérifié par le serveur) et envoie la commande. */
  async placeFoodOrder(args: { card: ZenCard; shop: Place; mode: FoodOrder['mode']; address?: Address; pin: string }): Promise<FoodOrder> {
    const o = await api<Json>('/orders/meal', { body: { ...this.mealBody(args.shop, args.mode, args.address), cardId: args.card.id, pin: args.pin } });
    const order = this.toFoodOrder(o);
    this.data.foodOrders.unshift(order);
    this.cartState = null;
    this.changed();
    this.refreshCards().catch(() => undefined);
    return order;
  }

  /** Possible tant que le restaurant n'a pas accepté la commande. */
  async cancelFoodOrder(order: FoodOrder) {
    const o = await api<Json>(`/orders/${order.id}/cancel`, { body: {} });
    this.data.foodOrders = this.data.foodOrders.map((f) => (f.id === order.id ? this.toFoodOrder(o) : f));
    this.changed();
    this.refreshCards().catch(() => undefined);
  }

  /** Fil de messages d'une commande (relu à l'ouverture de la conversation et régulièrement). */
  async loadMessages(order: FoodOrder) {
    const list = await api<Json[]>(`/orders/${order.id}/messages`);
    const messages = list.map((m) => ({
      id: Number(m.id),
      fromMe: m.sender === 'CLIENT',
      text: m.body,
      date: new Date(m.createdAt),
      author: m.merchantName ?? undefined,
    }));
    this.messages.set(order.id, messages);
    this.data.foodOrders = this.data.foodOrders.map((f) => (f.id === order.id ? { ...f, messages } : f));
    this.changed();
  }

  /** Message texte (l'envoi de photos n'a pas encore d'API). */
  async sendMessage(order: FoodOrder, message: Pick<ChatMessage, 'text' | 'photo'>) {
    if (!message.text) throw new ApiError(501, 'INDISPONIBLE', "L'envoi de photos n'est pas encore disponible.");
    await api(`/orders/${order.id}/messages`, { body: { body: message.text } });
    await this.loadMessages(order);
  }

  // ---------- Adresses ----------

  get addresses(): Address[] {
    return this.data.addresses;
  }

  get defaultAddress(): Address | undefined {
    return this.addresses.find((a) => a.isDefault) ?? this.addresses[0];
  }

  async saveAddress(values: Omit<Address, 'id' | 'isDefault'>, existing?: Address): Promise<Address> {
    const body = { label: values.name, district: values.district, landmark: values.landmark, latitude: values.lat, longitude: values.lng, phone: values.phone };
    const a = await api<Json>(existing ? `/addresses/${existing.id}` : '/addresses', { method: existing ? 'PUT' : 'POST', body });
    await this.refreshAddresses();
    return this.addresses.find((x) => x.id === Number(a.id))!;
  }

  async removeAddress(address: Address) {
    await api(`/addresses/${address.id}`, { method: 'DELETE' });
    await this.refreshAddresses();
  }

  async setDefaultAddress(address: Address) {
    await api(`/addresses/${address.id}`, {
      method: 'PUT',
      body: { label: address.name, district: address.district, landmark: address.landmark, latitude: address.lat, longitude: address.lng, phone: address.phone, isDefault: true },
    });
    await this.refreshAddresses();
  }

  // ---------- Paiement par QR ----------

  /** Lit le code d'une caisse (contenu du QR ou code de 8 caractères). */
  async lookupPaymentRequest(raw: string): Promise<PaymentRequest | 'unknown' | 'paid' | 'expired'> {
    const code = raw.trim().toUpperCase().replace(/^.*\//, '').replace(/[^A-Z0-9]/g, '');
    let r: Json;
    try {
      r = await api<Json>(`/qr/${encodeURIComponent(code)}`);
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) return 'unknown';
      throw e;
    }
    if (r.status === 'PAYEE') return 'paid';
    if (r.status !== 'EN_ATTENTE') return 'expired';
    const items = Array.isArray(r.items) ? (r.items as Json[]) : [];
    return {
      code: r.code,
      merchant: String(r.placeName),
      description: r.description ?? undefined,
      lines: items.map((l) => ({ name: l.name ?? l.label ?? 'Article', quantity: Number(l.quantity ?? l.qty ?? 1), price: Number(l.price ?? l.unitPrice ?? 0) })),
      total: Number(r.amount),
      expiresAt: new Date(Date.now() + Number(r.secondsLeft) * 1000),
    };
  }

  async payQr(card: ZenCard, request: PaymentRequest, pin: string): Promise<QrPayResult> {
    try {
      const r = await api<Json>(`/qr/${request.code}/pay`, { body: { cardId: card.id, pin } });
      this.refreshCards().catch(() => undefined);
      this.refreshNotifications().catch(() => undefined);
      return { ok: true, ref: r.reference, date: new Date(r.paidAt), balance: Number(r.balanceAfter) };
    } catch (e) {
      const code = e instanceof ApiError ? e.code : '';
      const message = (e as Error).message;
      if (code === 'PIN_INCORRECT') return { ok: false, reason: 'wrongPin' };
      if (code === 'SOLDE_INSUFFISANT') return { ok: false, reason: 'insufficient' };
      if (code === 'CARTE_INACTIVE') return { ok: false, reason: 'blocked', message };
      if (/expir/i.test(message)) return { ok: false, reason: 'expired' };
      if (/payée/i.test(message)) return { ok: false, reason: 'paid' };
      return { ok: false, reason: 'other', message };
    }
  }

  // ---------- Notifications ----------

  get notifications(): AppNotification[] {
    return this.data.notifications;
  }

  get unreadCount() {
    return this.notifications.filter((n) => !n.read).length;
  }

  markNotificationsRead() {
    if (this.unreadCount === 0) return;
    this.data.notifications = this.data.notifications.map((n) => ({ ...n, read: true }));
    this.changed();
    api('/notifications/read-all', { body: {} }).catch(() => undefined);
  }

  // ---------- Divers (sur le téléphone) ----------

  get complaints(): Complaint[] {
    const list = this.me ? (this.prefs.complaints[this.me.id] ?? []) : [];
    return list.map((c) => ({ ...c, date: new Date(c.date) }));
  }

  /** Réclamations : gardées sur le téléphone (pas encore d'API). */
  addComplaint(complaint: Complaint) {
    if (!this.me) return;
    const list = this.prefs.complaints[this.me.id] ?? [];
    list.unshift({ ...complaint, date: complaint.date.toISOString() });
    this.prefs.complaints[this.me.id] = list;
    this.savePrefs();
    this.changed();
  }

  get pinLock() {
    return this.prefs.pinLock;
  }

  get fingerprintLock() {
    return this.prefs.fingerprintLock;
  }

  setPinLock(value: boolean) {
    this.prefs.pinLock = value;
    this.savePrefs();
    this.changed();
  }

  setFingerprintLock(value: boolean) {
    this.prefs.fingerprintLock = value;
    this.savePrefs();
    this.changed();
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

/** Version à jour d'une carte passée à un écran (solde et historique relus par le serveur). */
export function useLiveCard(card: ZenCard): ZenCard {
  const state = useAppState();
  return state.cards.find((c) => c.id === card.id) ?? card;
}
