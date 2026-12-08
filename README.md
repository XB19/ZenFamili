# ZenFamili (React)

Application ZenFamili du groupe ZENER, réécrite en React à partir de l'application
Flutter `zenfamili_app` (mêmes écrans, couleurs, polices et images). Toutes ses données
viennent du backend `backend/` : il n'y a plus de données codées en dur dans le front.

## Lancer

1. Lancer le backend (voir `backend/README.md`, port 8390 par défaut). Pour les cartes,
   il appelle l'API partenaire du Station Manager (`ZENER_URL`, `ZENER_PARTNER_KEY`).
2. Lancer le front :

       npm install
       npm run dev

L'adresse du backend se règle avec `VITE_API_URL` (par défaut `http://localhost:8390`),
par exemple dans un fichier `.env.local` (voir `.env.example`). L'origine du front doit
figurer dans `CORS_ORIGINS` du backend.

Production : `VITE_API_URL=https://… npm run build`, puis servir le dossier `dist/`.

## Organisation

- `src/screens/` : écrans
- `src/widgets/` : composants partagés (ZenCard, barre de navigation, champs, Scaffold)
- `src/navigation.tsx` : pile d'écrans (équivalent du Navigator Flutter, branchée sur le bouton retour du navigateur)
- `src/ui.tsx` : messages (snackbar), boîtes de dialogue et feuilles du bas
- `src/api/client.ts` : appels à l'API (jeton, erreurs `{ code, message }` en français)
- `src/state/appState.ts` : cache des données du serveur (catalogue, lieux, cartes, commandes,
  adresses, notifications), relu toutes les 10 s quand un client est connecté
- `src/data/constants.ts` : choix fixes de l'interface (pays, moyens de paiement, montants, types de pièce)
- `src/utils/position.ts` : position du téléphone (distances), centre de Lomé par défaut
- `src/data/legalContent.ts` : À propos, CGU, confidentialité
- `src/config.ts` : numéros de support et lien WhatsApp à renseigner
- `src/theme.ts` : couleurs ZENER

## Démonstration

Les données de démonstration sont créées par le backend (`DEMO_DATA=true`, base vide),
voir `backend/README.md` :

- Client avec ZenCard : +228 90 00 00 01, mot de passe `zenfamili` (carte Club de la
  démonstration du Station Manager, PIN `1234`) ; client sans carte : +228 90 00 00 02.
- Code SMS : affiché à l'écran quand le backend tourne avec `OTP_EXPOSE=true`.
- Paiements simulés (Mixx by Yas, Flooz, Coris Money, Ecobank, carte Visa / Mastercard) : confirmés après
  `PAYMENT_SIMULATED_SECONDS` (5 s).
- Menu et restaurants Bonici : repris du site bonici.africa refait (menus PDF d'octobre 2026, positions Google Maps),
  migration `backend/.../V4__menu_et_restaurants_bonici.sql`. Tailles et parfums (pizza Moyenne / Grande…) choisis sur
  la fiche du produit ; photos d'illustration dans `public/assets/images/bonici` (licence Unsplash, voir `CREDITS.md`).
  Position de Bonici Tam Tam encore approximative.
- Commerçants (caisse, commandes) : `bonici.agoe@zenfamili.tg`… / `zenfamili`. Une demande
  de paiement QR créée par une caisse se paie dans « Payer par QR › Saisir le code ».

Encore gardé sur le téléphone, faute d'API : réclamations, demande de certification,
verrouillage par PIN / empreinte, carburant préféré d'une carte. Pas encore disponibles :
transfert entre cartes, photo dans la conversation, changement de numéro de téléphone.

Le code est transpilé pour Chrome 83 (WebView des émulateurs Android 11 sans
Chrome). Ce moteur ignore l'espacement `gap` des flexbox : `src/utils/flexGap.ts`
le remplace alors par des marges (il ne fait rien ailleurs). Il ne peut pas décaler
un texte nu : dans un conteneur flex avec `gap`, entourer le texte d'un `<span>`.

## Dépôt

- À la racine : l'application ZenFamili en React (Vite, TypeScript). Elle remplace l'ancienne application Flutter.
- `backend/` : le backend Spring Boot (voir `backend/README.md`), appelé par l'application React.
