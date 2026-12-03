# ZenFamili (React)

Application ZenFamili du groupe ZENER, front uniquement, réécrite en React à partir
de l'application Flutter `zenfamili_app`. Mêmes écrans, mêmes données de démonstration,
mêmes couleurs, polices et images.

## Lancer

    npm install
    npm run dev

Production : `npm run build`, puis servir le dossier `dist/`.

## Organisation

- `src/screens/` : écrans
- `src/widgets/` : composants partagés (ZenCard, barre de navigation, champs, Scaffold)
- `src/navigation.tsx` : pile d'écrans (équivalent du Navigator Flutter, branchée sur le bouton retour du navigateur)
- `src/ui.tsx` : messages (snackbar), boîtes de dialogue et feuilles du bas
- `src/state/appState.ts` : état en mémoire, simule le serveur
- `src/data/mockData.ts` : données de démonstration, à remplacer par l'API
- `src/data/legalContent.ts` : À propos, CGU, confidentialité
- `src/config.ts` : numéros de support et lien WhatsApp à renseigner
- `src/theme.ts` : couleurs ZENER

## Démonstration

Sans backend, `src/state/appState.ts` simule le serveur. Seuls les comptes et la
session sont gardés (localStorage) ; cartes, commandes et adresses repartent des
données de démonstration au rechargement.

- Compte de démo : +228 90 00 00 01, mot de passe `zenfamili` (avec une ZenCard).
- Code SMS : `123456` (affiché à l'écran à chaque envoi).
- Code PIN des cartes : `1234` ; trois erreurs bloquent la carte.
- Paiement QR, « Saisir le code » : `BNC9TQ3D` (1 500 F), `BNC24A7K` (6 000 F),
  `OAS7Q2XM` (6 850 F).
- Mobile money : confirmé après 5 s ; un numéro finissant par `99` échoue.
- Commande de carte : en préparation après 10 s, prête au retrait après 25 s,
  retirée (carte liée au compte) après 85 s.
- Commande Bonici / Daba : acceptée, préparée puis livrée en moins d'une minute ;
  refusée et remboursée si le restaurant est fermé à l'heure de la commande.

La carte des lieux utilise les tuiles OpenStreetMap ; les coordonnées des lieux,
le menu Bonici et les avantages des cartes sont provisoires (`src/data/mockData.ts`).

Le code est transpilé pour Chrome 83 (WebView des émulateurs Android 11 sans
Chrome). Ce moteur ignore l'espacement `gap` des flexbox : `src/utils/flexGap.ts`
le remplace alors par des marges (il ne fait rien ailleurs). Il ne peut pas décaler
un texte nu : dans un conteneur flex avec `gap`, entourer le texte d'un `<span>`.

## Dépôt

- À la racine : l'application ZenFamili en React (Vite, TypeScript). Elle remplace l'ancienne application Flutter.
- `backend/` : le backend (voir `backend/README.md`). L'application React ne l'appelle pas encore : ses données viennent de `src/data/mockData.ts`.
