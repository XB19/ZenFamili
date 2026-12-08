import {
  ALL_FUELS,
  type Account,
  type CardType,
  type Category,
  type Country,
  type PaymentMethod,
  type Place,
  type PlaceKind,
  type Product,
  type QrLine,
  type Subcategory,
  type ZenCard,
} from '../models';
import { distanceKm } from '../utils/geo';

/** Données de démonstration reprises des maquettes.
 * Ce fichier est le seul à remplacer lors du branchement au backend. */
const img = (name: string) => `assets/images/${name}`;

export const userName = 'KOMADAN JOSUE';

/** Code PIN des cartes de démonstration (y compris celles retirées après commande). */
export const DEMO_CARD_PIN = '1234';

/** Code reçu « par SMS » en démonstration. */
export const DEMO_SMS_CODE = '123456';

export const countries: Country[] = [
  { name: 'Togo', dial: '+228' },
  { name: 'Bénin', dial: '+229' },
  { name: 'Burkina Faso', dial: '+226' },
];

/** Compte de démonstration : +228 90 00 00 01, mot de passe `zenfamili`. */
export const demoAccount: Account = {
  firstName: 'Josue',
  lastName: 'Komadan',
  dial: '+228',
  phone: '90000001',
  email: '',
  password: 'zenfamili',
  certification: 'none',
};

export const mainCard = (id: number): ZenCard => ({
  id,
  number: '01000111000000001234',
  owner: userName,
  expiry: '28/10/2031',
  balance: 2000,
  fuelType: ALL_FUELS,
  pin: DEMO_CARD_PIN,
  pinAttempts: 0,
  blocked: false,
  transactions: [
    {
      ref: 'ZH-648526',
      date: new Date(2026, 9, 28, 12, 35),
      place: 'ZENER SIEGE',
      amount: 2000,
      balanceAfter: 2000,
      kind: 'deposit',
    },
  ],
});

export const paymentMethods: PaymentMethod[] = [
  { id: 'mixx', name: 'Mixx by Yas', short: 'MIXX', kind: 'mobile', logo: img('pay_yas.jpg') },
  { id: 'flooz', name: 'Flooz (Moov Money)', short: 'FLOOZ', kind: 'mobile', logo: img('pay_moov.jpg') },
  { id: 'coris', name: 'Coris Money', short: 'CORIS', kind: 'mobile', logo: img('pay_coris.webp') },
  { id: 'visa', name: 'Carte Visa / Mastercard', short: 'VISA', kind: 'card' },
];

export const presetAmounts = [500, 1000, 2000, 3000, 5000, 10000, 15000, 20000, 25000];

export const fuels: [string, string][] = [
  ['Xtraline', img('fuel_xtraline_s.jpg')],
  ['Xtrazole', img('fuel_xtrazole.jpg')],
  ['Super', img('fuel_super.jpg')],
  ['Gasoil', img('fuel_gasoil.jpg')],
];

// Seul le prix du Xtraline figure sur les maquettes : les trois autres sont
// provisoires.
const fuelProducts: Product[] = [
  {
    name: 'Xtraline',
    subtitle: 'Carburant Xtraline',
    description:
      'Le carburant Xtraline pour améliorer les performances du moteur ' +
      'tout en réduisant la consommation.',
    price: 685,
    unit: 'Litre',
    images: [img('fuel_xtraline.jpg'), img('fuel_pompe.jpg'), img('fuel_xtraline.jpg')],
  },
  {
    name: 'Xtrazole',
    subtitle: 'Carburant Xtrazole',
    description: 'Le carburant Xtrazole, disponible dans les Oasis ZENER.',
    price: 685,
    unit: 'Litre',
    images: [img('fuel_xtrazole.jpg')],
  },
  {
    name: 'Super',
    subtitle: 'Carburant Super',
    description: 'Le carburant Super, disponible dans les Oasis ZENER.',
    price: 685,
    unit: 'Litre',
    images: [img('fuel_super.jpg')],
  },
  {
    name: 'Gasoil',
    subtitle: 'Carburant Gasoil',
    description: 'Le Gasoil, disponible dans les Oasis ZENER.',
    price: 685,
    unit: 'Litre',
    images: [img('fuel_gasoil.jpg')],
  },
];

const dabaProducts: Product[] = [
  {
    name: 'Poulet (1 Kg)',
    subtitle: 'Bon pour les rotis et à cuire en sauce',
    description: 'Bon pour les rotis et à cuire en sauce',
    price: 2600,
    images: [img('p_poulet.jpg')],
  },
  {
    name: 'Blanc de poulet (1 Kg)',
    subtitle: 'Bon pour un roti au beurre et aux fines herbes',
    description: 'Bon pour un roti au beurre et aux fines herbes',
    price: 6000,
    images: [img('p_blanc.jpg')],
  },
  {
    name: 'Cuisses de poulet (1 Kg)',
    subtitle: 'Bonnes pour la friture et barbecue',
    description: 'Bonnes pour la friture et barbecue',
    price: 2200,
    images: [img('p_cuisses.jpg')],
  },
  {
    name: 'Ailes de poulet (1 Kg)',
    subtitle: 'Bonnes pour la friture',
    description: 'Bonnes pour la friture',
    price: 2000,
    images: [img('p_ailes.jpg')],
  },
  {
    name: 'Gésiers (1 Kg)',
    subtitle: 'Bons pour les brochettes',
    description: 'Bons pour les brochettes',
    price: 1900,
    images: [img('p_gesiers.jpg')],
  },
  {
    name: 'Poulet Fumé (1 Kg)',
    subtitle: 'Bon pour les sauces graines',
    description: 'Bon pour les sauces graines',
    price: 3400,
    images: [img('p_fume.jpg')],
  },
  {
    name: 'Paté de foie (200g)',
    subtitle: 'Parfait pour une bonne tartine',
    description:
      'Parfait pour une bonne tartine et petit déjeuner et le gouter des ' + 'enfants',
    price: 1000,
    images: [img('p_pate.jpg'), img('p_pate.jpg'), img('p_pate.jpg')],
  },
];

// Menu Bonici provisoire, en attendant l'API : noms et prix indicatifs.
const dish = (name: string, subtitle: string, price: number): Product => ({
  name,
  subtitle,
  description: subtitle,
  price,
  images: [],
});

const boniciOther: Product = {
  name: 'Autre',
  subtitle: 'Autre conso Bonici dont le prix est modifiable',
  description: 'Autre conso Bonici dont le prix est modifiable',
  price: 0,
  images: [],
  freeAmount: true,
};

const boniciSubcategories: Subcategory[] = [
  {
    title: 'Déjeuner',
    subtitle: 'Plats du jour et formules midi',
    products: [
      dish('Riz sauce arachide', 'Riz blanc, sauce arachide au poulet', 2000),
      dish('Spaghetti bolognaise', 'Pâtes à la viande hachée', 2500),
      boniciOther,
    ],
  },
  {
    title: 'Burgers',
    subtitle: 'Burgers servis avec frites',
    products: [
      dish('Burger Bonici', 'Steak, salade, tomate, sauce maison', 2500),
      dish('Cheese burger', 'Steak, cheddar, oignons', 3000),
      dish('Double burger', 'Deux steaks, cheddar, sauce maison', 4000),
    ],
  },
  {
    title: 'Boissons',
    subtitle: 'Sodas, eaux et jus locaux',
    products: [
      dish('Coca-Cola 33 cl', 'Canette fraîche', 500),
      dish('Eau minérale 1,5 L', 'Bouteille', 500),
      dish('Jus de bissap', 'Jus local, 50 cl', 700),
    ],
  },
  {
    title: 'Coin local',
    subtitle: 'Les plats de chez nous',
    products: [
      dish('Akoumé sauce gombo', 'Pâte de maïs, sauce gombo', 1500),
      dish('Fufu sauce arachide', 'Fufu d’igname, sauce arachide', 2000),
    ],
  },
  {
    title: 'Pizzas',
    subtitle: 'Pizzas cuites au four',
    products: [dish('Pizza Reine', 'Jambon, champignons, fromage', 5000), dish('Pizza 4 fromages', 'Quatre fromages', 6000)],
  },
  {
    title: 'Sandwich',
    subtitle: 'Sandwichs chauds et froids',
    products: [dish('Sandwich jambon-fromage', 'Pain baguette', 1500), dish('Sandwich thon', 'Thon, crudités', 1500)],
  },
  {
    title: 'Chawarma',
    subtitle: 'Chawarmas poulet et bœuf',
    products: [dish('Chawarma poulet', 'Poulet mariné, crudités', 2000), dish('Chawarma bœuf', 'Bœuf mariné, crudités', 2500)],
  },
  {
    title: 'Fried Chicken',
    subtitle: 'Poulet frit croustillant',
    products: [dish('Poulet frit 3 pièces', 'Avec frites', 3000), dish('Ailes frites x6', 'Ailes épicées', 2500)],
  },
];

export const categories: Category[] = [
  {
    title: 'Carburant',
    subtitle: 'Xtraline, Super, Xtrazole, Gasoil',
    icon: img('cat_carburant.png'),
    products: fuelProducts,
  },
  {
    title: 'Lubrifiants',
    subtitle: 'Lubrifiants pour vos moteurs',
    icon: img('cat_lubrifiants.png'),
    products: [],
    subcategories: [
      { title: 'ELF', subtitle: 'Huiles moteur et lubrifiants ELF', products: [] },
      { title: 'TEXACO', subtitle: 'Huiles moteur et lubrifiants TEXACO', products: [] },
    ],
  },
  {
    title: 'Gaz',
    subtitle: 'Sodigaz, Enora et Accessoires',
    icon: img('cat_gaz.png'),
    products: [],
    subcategories: [
      { title: 'Sodigaz', subtitle: 'Bouteilles de gaz Sodigaz', products: [] },
      { title: 'Enora', subtitle: 'Bouteilles de gaz Enora', products: [] },
      { title: 'Accessoires', subtitle: 'Détendeurs, tuyaux et réchauds', products: [] },
    ],
  },
  {
    title: 'Kits Solaires',
    subtitle: 'Kits solaires pour vos maisons',
    icon: img('cat_solaire.png'),
    products: [],
  },
  {
    title: 'Boutiques Daba',
    subtitle: 'Poulets et Produits DABA',
    icon: img('cat_daba.png'),
    products: dabaProducts,
    brand: 'daba',
  },
  {
    title: 'Restaurants Bonici',
    subtitle: 'Restauration rapide Bonici',
    icon: img('cat_bonici.png'),
    products: [],
    brand: 'bonici',
    subcategories: boniciSubcategories,
  },
  { title: 'Commander ZenCard', subtitle: 'Votre carte ZENER', products: [], cardOrder: true },
  { title: 'Téléphones & Tablettes', subtitle: 'Smartphones et tablettes', products: [] },
];

/** Position du client en démonstration (Lomé) ; l'application lit celle du téléphone. */
export const userPosition = { lat: 6.1775, lng: 1.2155 };

type PlaceSeed = Omit<Place, 'distanceKm' | 'phone' | 'address'> & { address?: string };

// Coordonnées approximatives, à remplacer par celles de l'API. Les numéros de
// téléphone des lieux ne figurent pas dans les maquettes : à renseigner.
const placeSeeds: PlaceSeed[] = [
  { id: 'o-lycee', kind: 'oasis', name: 'LYCEE FRANCAIS', city: 'Lomé, Adjololo', lat: 6.1432, lng: 1.2505, opensAt: 0, closesAt: 24, cardPickup: true },
  { id: 'o-agoe', kind: 'oasis', name: 'AGOE 2 LIONS', city: 'Lomé, Agoe 2 Lions', lat: 6.2145, lng: 1.1965, opensAt: 0, closesAt: 24, cardPickup: true },
  { id: 'o-aneho', kind: 'oasis', name: 'ANEHO KPOTA', city: 'Aneho, Kpota', lat: 6.228, lng: 1.595, opensAt: 6, closesAt: 22 },
  { id: 'o-kpalime', kind: 'oasis', name: 'KPALIME KPETA', city: 'Kpalime, Kpeta', lat: 6.9, lng: 0.63, opensAt: 6, closesAt: 22 },
  { id: 'o-ramatou', kind: 'oasis', name: 'RAMATOU', city: 'Lomé, Ramatou', lat: 6.14, lng: 1.17, opensAt: 6, closesAt: 22, cardPickup: true },
  { id: 'o-tsevie', kind: 'oasis', name: 'TSEVIE', city: 'Tsevie', lat: 6.426, lng: 1.213, opensAt: 6, closesAt: 22 },
  { id: 'o-kara', kind: 'oasis', name: 'KARA', city: 'Kara', lat: 9.551, lng: 1.186, opensAt: 6, closesAt: 22, cardPickup: true },
  { id: 'o-telessou', kind: 'oasis', name: 'TELESSOU', city: 'Lomé, Telessou', lat: 6.1962, lng: 1.2142, opensAt: 0, closesAt: 24, cardPickup: true },
  { id: 'o-tamtam', kind: 'oasis', name: 'TAM-TAM', city: 'Lomé, Adewi', lat: 6.2085, lng: 1.2465, opensAt: 6, closesAt: 22 },
  { id: 'o-blitta', kind: 'oasis', name: 'BLITTA', city: 'Blitta', lat: 8.323, lng: 0.983, opensAt: 6, closesAt: 22 },
  { id: 'o-atakpame', kind: 'oasis', name: 'ATAKPAME', city: 'Atakpamé', lat: 7.533, lng: 1.126, opensAt: 6, closesAt: 22 },
  { id: 'b-agoe', kind: 'bonici', name: 'AGOE 2 LIONS', city: 'Lomé, Agoe 2 Lions', lat: 6.2149, lng: 1.1971, opensAt: 8, closesAt: 22 },
  { id: 'b-lycee', kind: 'bonici', name: 'LYCEE FRANCAIS', city: 'Lomé, Adjololo', lat: 6.1436, lng: 1.2511, opensAt: 8, closesAt: 22 },
  { id: 'b-telessou', kind: 'bonici', name: 'TELESSOU', city: 'Lomé, Telessou', lat: 6.1967, lng: 1.2148, opensAt: 8, closesAt: 22 },
  { id: 'd-agoe', kind: 'daba', name: 'AGOE', city: 'Lomé, Agoe', lat: 6.218, lng: 1.205, opensAt: 8, closesAt: 20 },
  { id: 'd-adewi', kind: 'daba', name: 'ADEWI', city: 'Lomé, Adewi', lat: 6.17, lng: 1.245, opensAt: 8, closesAt: 20 },
  { id: 'p-be', kind: 'pos', name: 'BE KLIKAME', city: 'Lomé, Bè Klikamé', lat: 6.16, lng: 1.205, opensAt: 7, closesAt: 19, cardPickup: true },
  { id: 'p-agbalepedo', kind: 'pos', name: 'AGBALEPEDO', city: 'Lomé, Agbalépédo', lat: 6.2, lng: 1.18, opensAt: 7, closesAt: 19, cardPickup: true },
];

export const places: Place[] = placeSeeds
  .map((p) => ({
    ...p,
    address: p.address ?? p.city,
    phone: '',
    distanceKm: distanceKm(userPosition, p),
  }))
  .sort((a, b) => a.distanceKm - b.distanceKm);

export const placesOf = (kind: PlaceKind) => places.filter((p) => p.kind === kind);

/** Types de ZenCard proposés à la commande (avantages indicatifs). */
export const cardTypes: CardType[] = [
  {
    id: 'classic',
    name: 'ZenCard Classique',
    price: 1000,
    deposit: 0,
    perks: ['Paiement dans les Oasis, Bonici et Daba', 'Recharge par mobile money', 'Suivi des dépenses dans ZenFamili'],
  },
  {
    id: 'club',
    name: 'ZenCard Club',
    price: 10000,
    deposit: 200000,
    perks: ['200 000 F crédités sur la carte à la remise', 'Tous les avantages de la Classique', 'Conseiller dédié'],
  },
];

export const idTypes = ["Carte d'identité", 'Passeport', 'Permis de conduire', "Carte d'électeur"];

/** Frais de livraison indicatifs selon la distance (confirmés par le restaurant). */
export function deliveryEstimate(km: number, mode: 'delivery' | 'pickup') {
  if (mode === 'pickup') return { fee: 0, etaMinutes: 20 };
  const fee = Math.max(500, Math.round((300 + 150 * km) / 50) * 50);
  return { fee, etaMinutes: 20 + Math.ceil(km * 4) };
}

export const couriers = ['Kossi A.', 'Afi M.', 'Yao K.'];

/** Demandes de paiement affichées par les caisses (QR ou code de 8 caractères).
 * Saisir un de ces codes dans « Saisir le code » pour essayer le paiement. */
export const qrRequests: { code: string; merchant: string; lines: QrLine[] }[] = [
  {
    code: 'BNC9TQ3D',
    merchant: 'Bonici Telessou',
    lines: [
      { name: 'Sandwich thon', quantity: 1, price: 1500 },
    ],
  },
  {
    code: 'BNC24A7K',
    merchant: 'Bonici Agoè 2 Lions',
    lines: [
      { name: 'Burger Bonici', quantity: 2, price: 2500 },
      { name: 'Coca-Cola 33 cl', quantity: 2, price: 500 },
    ],
  },
  { code: 'OAS7Q2XM', merchant: 'Oasis Telessou', lines: [{ name: 'Xtraline', quantity: 10, price: 685 }] },
];

export const complaintSubjects = [
  'Recharge ZenCard',
  'Transaction',
  'Commande',
  'Station',
  'Application',
  'Autre',
];
