import type { Country, PaymentMethod } from '../models';

/** Choix fixes de l'interface. Les données (catalogue, lieux, types de carte, cartes,
 * commandes…) viennent toutes de l'API : voir `src/state/appState.ts`. */
const img = (name: string) => `assets/images/${name}`;

export const countries: Country[] = [
  { name: 'Togo', dial: '+228' },
  { name: 'Bénin', dial: '+229' },
  { name: 'Burkina Faso', dial: '+226' },
];

/** Moyens de paiement ; `provider` = code attendu par l'API (`/api/payments`). */
export const paymentMethods: (PaymentMethod & { provider: string })[] = [
  { id: 'mixx', name: 'Mixx by Yas', short: 'MIXX', kind: 'mobile', logo: img('pay_yas.jpg'), provider: 'MIXX' },
  { id: 'flooz', name: 'Flooz (Moov Money)', short: 'FLOOZ', kind: 'mobile', logo: img('pay_moov.jpg'), provider: 'MOOV' },
  { id: 'coris', name: 'Coris Money', short: 'CORIS', kind: 'mobile', logo: img('pay_coris.webp'), provider: 'CORIS' },
  { id: 'visa', name: 'Carte Visa / Mastercard', short: 'VISA', kind: 'card', provider: 'VISA' },
  // Confirmé dans l'application Ecobank Mobile liée au numéro.
  {
    id: 'ecobank',
    name: 'Ecobank',
    short: 'ECOBANK',
    kind: 'mobile',
    badge: { text: 'eco', background: 'linear-gradient(135deg, #0B6FB0, #004B7C)', color: '#fff' },
    provider: 'ECOBANK',
  },
];

export const providerOf = (method: PaymentMethod) => paymentMethods.find((m) => m.id === method.id)?.provider ?? 'MIXX';

export const presetAmounts = [500, 1000, 2000, 3000, 5000, 10000, 15000, 20000, 25000];

/** Préférence de carburant d'une carte (gardée sur le téléphone). */
export const fuels: [string, string][] = [
  ['Xtraline', img('fuel_xtraline_s.jpg')],
  ['Xtrazole', img('fuel_xtrazole.jpg')],
  ['Super', img('fuel_super.jpg')],
  ['Gasoil', img('fuel_gasoil.jpg')],
];

export const idTypes = ["Carte d'identité", 'Passeport', 'Permis de conduire', "Carte d'électeur"];

export const complaintSubjects = ['Recharge ZenCard', 'Transaction', 'Commande', 'Station', 'Application', 'Autre'];

/** Avantages affichés par type de carte (le prix et le dépôt viennent de l'API). */
export const cardPerks: Record<string, string[]> = {
  CLASSIQUE: ['Paiement dans les Oasis, Bonici et Daba', 'Recharge par mobile money', 'Suivi des dépenses dans ZenFamili'],
  CLUB: ['Dépôt crédité sur la carte à la remise', 'Tous les avantages de la Classique', 'Prix et plafonds Club'],
};
