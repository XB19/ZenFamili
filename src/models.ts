export type TxKind = 'deposit' | 'purchase' | 'transferOut';

export interface Transaction {
  ref: string;
  date: Date;
  place: string;
  amount: number;
  balanceAfter: number;
  kind: TxKind;
  label?: string;
}

export const isCredit = (tx: Transaction) => tx.kind === 'deposit';

const kindTitles: Record<TxKind, string> = {
  deposit: 'Dépôt',
  purchase: 'Achat',
  transferOut: 'Transfert',
};

export const txTitle = (tx: Transaction) => tx.label ?? kindTitles[tx.kind];

export const ALL_FUELS = 'Tout type de carburant';

export interface ZenCard {
  /** Identifiant de la liaison au compte (backend ZenFamili). */
  id: number;
  number: string;
  owner: string;
  expiry: string;
  balance: number;
  /** Préférence de carburant, gardée sur le téléphone. */
  fuelType: string;
  transactions: Transaction[];
  /** Le code PIN est vérifié par le serveur à chaque dépense. */
  blocked: boolean;
  /** Type (« Classique », « Club ») et état au Station Manager. */
  typeLabel?: string;
  statusLabel?: string;
  /** Carte remise sans code PIN : à choisir avant de payer. */
  pinSet: boolean;
}

export interface PaymentMethod {
  id: string;
  /** Nom complet (« Mixx by Yas »). */
  name: string;
  /** Nom court des tuiles (« MIXX »). */
  short: string;
  /** Mobile money (paie depuis un numéro) ou carte bancaire. */
  kind: 'mobile' | 'card';
  logo?: string;
  /** Pastille dessinée quand il n'y a pas d'image (texte, fond, couleur du texte). */
  badge?: { text: string; background: string; color: string };
}

/** Moyen de paiement retenu et compte qui paie : numéro mobile money
 * (le sien ou celui d'un proche) ou fin du numéro de la carte bancaire. */
export interface PaymentChoice {
  method: PaymentMethod;
  dial: string;
  phone: string;
  cardLast4?: string;
}

// ---------- Compte ----------

export interface Country {
  name: string;
  dial: string;
}

export type Certification = 'none' | 'pending' | 'verified';

export interface Account {
  id: number;
  firstName: string;
  lastName: string;
  dial: string;
  /** Numéro local, chiffres seulement. */
  phone: string;
  email: string;
  certification: Certification;
}

export const accountKey = (dial: string, phone: string) => `${dial}${phone}`;

// ---------- Catalogue ----------

export type Brand = 'bonici' | 'daba';

export const brandNames: Record<Brand, string> = { bonici: 'Bonici', daba: 'Daba' };

export interface Product {
  id: number;
  name: string;
  subtitle: string;
  description: string;
  price: number;
  images: string[];
  /** Renseigné pour les produits vendus à l'unité de mesure (ex. `Litre`). */
  unit?: string;
  /** Prix saisi par le client (ex. « Autre » chez Bonici). */
  freeAmount?: boolean;
  /** Tailles ou parfums (pizza Moyenne / Grande…) : chacun est un produit à son prix, c'est lui qui se commande. */
  variants?: ProductVariant[];
}

export interface ProductVariant {
  id: number;
  label: string;
  price: number;
}

/** Produit commandé pour une variante : identifiant et prix de la variante, nom « Pizza Bonici · Grande ». */
export function variantProduct(product: Product, variant: ProductVariant): Product {
  return { ...product, id: variant.id, name: `${product.name} · ${variant.label}`, price: variant.price, variants: undefined };
}

export interface Subcategory {
  code: string;
  title: string;
  subtitle: string;
  icon?: string;
  products: Product[];
}

export interface Category {
  code: string;
  title: string;
  subtitle: string;
  icon?: string;
  products: Product[];
  subcategories?: Subcategory[];
  /** Enseigne dont les produits se commandent au panier. */
  brand?: Brand;
  /** Ouvre le parcours « Commander une ZenCard » au lieu d'une liste. */
  cardOrder?: boolean;
}

export interface Order {
  id: number;
  ref: string;
  product: Product;
  quantity: number;
  total: number;
  date: Date;
  cardNumber: string;
  beneficiary?: string;
  detail?: string;
}

// ---------- Lieux ----------

export type PlaceKind = 'oasis' | 'bonici' | 'daba' | 'pos';

export const placeKindNames: Record<PlaceKind, string> = {
  oasis: 'Oasis',
  bonici: 'Bonici',
  daba: 'Daba',
  pos: 'Point de vente',
};

export interface Place {
  id: string;
  kind: PlaceKind;
  /** Nom sans le préfixe du type (« AGOE 2 LIONS »). */
  name: string;
  city: string;
  address: string;
  distanceKm: number;
  lat: number;
  lng: number;
  phone: string;
  /** Heures d'ouverture, de 0 à 24. */
  opensAt: number;
  closesAt: number;
  /** Horaires en clair (« Tous les jours, 6 h - 22 h »). */
  hours?: string;
  whatsapp?: string;
  contactName?: string;
  /** Prend les commandes dans l'application ; livre. */
  takesOrders?: boolean;
  delivers?: boolean;
  /** Remet les ZenCards commandées dans l'application. */
  cardPickup?: boolean;
}

/** `Oasis AGOE 2 LIONS`, `Bonici AGOE 2 LIONS`… */
export const placeTitle = (p: Place) => `${placeKindNames[p.kind]} ${p.name}`;

export const hoursLabel = (p: Place) => p.hours ?? (p.opensAt === 0 && p.closesAt === 24 ? '24h/24' : `${p.opensAt}h – ${p.closesAt}h`);

export function isOpen(p: Place, now = new Date()) {
  const h = now.getHours() + now.getMinutes() / 60;
  return h >= p.opensAt && h < p.closesAt;
}

// ---------- Commande de ZenCard ----------

export interface CardType {
  id: string;
  name: string;
  price: number;
  /** Dépôt crédité sur la carte à sa remise (Club). */
  deposit: number;
  perks: string[];
}

export type CardOrderStatus = 'unpaid' | 'paid' | 'preparing' | 'ready' | 'withdrawn' | 'cancelled';

export interface CardOrder {
  id: number;
  ref: string;
  date: Date;
  type: CardType;
  holderName: string;
  holderPhone: string;
  idType: string;
  idNumber: string;
  pickup: Place;
  total: number;
  paidWith: string;
  paidFrom: string;
  status: CardOrderStatus;
  history: Partial<Record<CardOrderStatus, Date>>;
  withdrawCode: string;
  /** Contenu du QR de retrait (quand la carte est prête). */
  withdrawQr?: string;
  cancelReason?: string;
}

// ---------- Panier et commandes Bonici / Daba ----------

export interface CartItem {
  id: number;
  product: Product;
  quantity: number;
  unitPrice: number;
  /** « Précisez votre consommation » (produits à montant libre). */
  detail?: string;
}

export interface Cart {
  brand: Brand;
  items: CartItem[];
  note: string;
}

export const cartCount = (cart: Cart | null) => cart?.items.reduce((n, i) => n + i.quantity, 0) ?? 0;
export const cartTotal = (cart: Cart | null) => cart?.items.reduce((n, i) => n + i.unitPrice * i.quantity, 0) ?? 0;

export interface Address {
  id: number;
  name: string;
  district: string;
  landmark: string;
  phone: string;
  lat: number;
  lng: number;
  isDefault: boolean;
}

export type FoodOrderStatus =
  | 'sent'
  | 'accepted'
  | 'preparing'
  | 'delivering'
  | 'ready'
  | 'delivered'
  | 'cancelled'
  | 'refused';

export interface ChatMessage {
  id: number;
  /** Nom de la personne du commerce qui a répondu. */
  author?: string;
  fromMe: boolean;
  text?: string;
  photo?: string;
  date: Date;
}

export interface FoodOrder {
  id: number;
  ref: string;
  date: Date;
  brand: Brand;
  shop: Place;
  items: CartItem[];
  note: string;
  mode: 'delivery' | 'pickup';
  address?: Address;
  distanceKm: number;
  etaMinutes: number;
  fee: number;
  subtotal: number;
  total: number;
  cardId: number;
  cardNumber: string;
  status: FoodOrderStatus;
  history: Partial<Record<FoodOrderStatus, Date>>;
  courier?: string;
  courierPhone?: string;
  refusalReason?: string;
  messages: ChatMessage[];
}

// ---------- Paiement par QR ----------

export interface QrLine {
  name: string;
  quantity: number;
  price: number;
}

export interface PaymentRequest {
  code: string;
  description?: string;
  merchant: string;
  lines: QrLine[];
  total: number;
  expiresAt: Date;
}

// ---------- Notifications ----------

export type NotificationTarget =
  | { kind: 'cardOrder'; ref: string }
  | { kind: 'foodOrder'; ref: string }
  | { kind: 'chat'; ref: string }
  | { kind: 'history' };

export interface AppNotification {
  id: number;
  date: Date;
  title: string;
  body: string;
  target?: NotificationTarget;
  read: boolean;
}

export interface Complaint {
  subject: string;
  description: string;
  date: Date;
  attachments: string[];
}
