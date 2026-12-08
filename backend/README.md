# ZenFamili — backend

API de l'application client **ZenFamili** du groupe ZENER (front React fait par l'équipe front, voir le document
« ZenFamili — Nouveaux écrans »). Spring Boot 3.4 / Java 17 / PostgreSQL, mêmes conventions que le ZENER Station
Manager (SQL explicite via `common/Db`, clés JSON en camelCase, erreurs `{ code, message }` en français, montants en
FCFA entiers).

Les **ZenCards restent au ZENER Station Manager** : ZenFamili ne garde que les numéros liés aux comptes et passe par
son API partenaire (`/api/partner`, clé `X-Partner-Key`) pour lire les soldes et l'historique, vérifier le PIN,
débiter, rembourser, recharger et attribuer une carte commandée.

## Lancer

Prérequis : Java 17, PostgreSQL, le Station Manager lancé avec `PARTNER_KEY`.

```bash
# base
psql -c "CREATE DATABASE zenfamili"
# Station Manager (central) : même clé des deux côtés
PARTNER_KEY=une-cle-partagee ./mvnw spring-boot:run           # dans Gestion-de-Station-Zener/backend
# ZenFamili
ZENER_URL=http://localhost:8090 ZENER_PARTNER_KEY=une-cle-partagee ./mvnw spring-boot:run
```

| Variable | Rôle | Défaut |
|---|---|---|
| `SERVER_PORT` | port de l'API | 8390 |
| `DB_URL`, `DB_USER`, `DB_PASSWORD` | PostgreSQL | `jdbc:postgresql://localhost:5434/zenfamili`, zener / zener |
| `ZENER_URL`, `ZENER_PARTNER_KEY` | Station Manager et sa clé partenaire | `http://localhost:8090`, vide |
| `JWT_SECRET` | 32 caractères min., obligatoire en production | clé de développement |
| `PAYMENT_SIMULATED_SECONDS` | mobile money simulé : confirmation automatique après N s (0 = jamais) | 5 |
| `OTP_EXPOSE` | renvoie le code SMS dans la réponse (**tests seulement**) | false |
| `DEV_ENDPOINTS` | `/api/dev/payments/{id}/confirm` et `/fail` | false |
| `DEMO_DATA` | données de démonstration sur une base vide | true |
| `CORS_ORIGINS` | origines autorisées du front | localhost:5173… |

Sur le PC de développement, l'API tourne sur **8490** (Windows réserve 8348-8447) avec la base sur 15434.

## Démonstration

Mot de passe de tous les comptes : `zenfamili`.

- Client avec carte : `+22890000001` (carte Club de démonstration du Station Manager `601128474410`, PIN `1234`), une adresse enregistrée.
- Client sans carte (pour commander une ZenCard) : `+22890000002`.
- Commerçants : `bonici.agoe@zenfamili.tg`, `daba.agoe@zenfamili.tg`, `oasis.agoe@zenfamili.tg` (remise des cartes), `siege@zenfamili.tg`.
- Caisses (paiement par QR) : `X-Terminal-Code: <code du lieu>` + `X-Terminal-Key: demo-<code en minuscules>`, ex. `BONICI-AGOE-2-LIONS` / `demo-bonici-agoe-2-lions`.
- Mobile money simulé (MIXX, MOOV, CORIS, ECOBANK, VISA) : un numéro qui finit par `99` voit son paiement refusé.
- Menu Bonici (V4) : un produit à variantes (tailles, parfums) a des produits enfants (`parent_id`, `variant`) renvoyés
  dans `variants` ; c'est l'enfant qui se commande (le parent est refusé : `VARIANTE_REQUISE`). `place_codes` limite les
  restaurants qui servent un produit (Red Bull : Aného, Kara, Ramatou ; sinon `PRODUIT_NON_SERVI`).
- Les positions GPS des lieux (`V2__catalogue_lieux.sql`) sont **approximatives** : à remplacer avant la mise en service.

## API

Client : `Authorization: Bearer <jeton>` (sauf inscription, connexion, catalogue, lieux).

| Domaine | Routes |
|---|---|
| Compte | `POST /api/auth/register`, `/verify` (code SMS), `/resend`, `/login`, `/password/forgot`, `/password/reset` ; `GET/PUT /api/me`, `POST /api/me/password`, `DELETE /api/me` (suppression) ; `GET /api/home` |
| Catalogue et lieux | `GET /api/catalog/categories`, `/categories/{code}` (sous-catégories ou produits, `?q=`), `/products/{id}`, `/search?q=` ; `GET /api/places?kind=OASIS\|BONICI\|DABA\|PDV&lat=&lng=&cardPickup=&orders=`, `/api/places/{id}` |
| Cartes | `GET /api/cards` (soldes en direct), `POST /api/cards` (numéro + PIN), `DELETE /api/cards/{id}`, `GET /api/cards/{id}` (mouvements), `POST /api/cards/{id}/pin`, `POST /api/cards/{id}/recharge` (mobile money) |
| Commande de carte | `GET /api/card-orders/types`, `POST /api/card-orders`, `POST /api/card-orders/{id}/pay`, `GET /api/card-orders`, `/{id}` (code de retrait quand elle est prête), `POST /{id}/cancel` |
| Paiements | `GET /api/payments/{id}` (écran « Paiement en attente ») |
| Commandes | `POST /api/orders/purchase` ; `POST /api/orders/meal/quote`, `POST /api/orders/meal` ; `GET /api/orders?kind=&active=`, `/{id}`, `POST /{id}/cancel`, `GET/POST /{id}/messages` |
| Adresses | `GET/POST /api/addresses`, `PUT/DELETE /api/addresses/{id}` |
| Paiement par QR | `GET /api/qr/{code}` (après le scan), `POST /api/qr/{code}/pay` |
| Notifications | `GET /api/notifications`, `POST /{id}/read`, `/read-all` |

Commerce : `POST /api/merchant/auth/login` puis `Bearer`, ou clé de caisse pour les demandes de paiement.

| Domaine | Routes |
|---|---|
| Commandes reçues | `GET /api/merchant/orders?active=`, `/{id}` (client, articles, adresse), `POST /{id}/status` (ACCEPTEE, REFUSEE + motif, EN_PREPARATION, EN_LIVRAISON, PRETE, LIVREE, RETIREE), `GET/POST /{id}/messages` |
| Cartes à remettre | `GET /api/merchant/card-orders`, `POST /{id}/prepare`, `/{id}/ready`, `POST /api/merchant/card-orders/handover` (code de retrait + numéro de la carte du stock) |
| Paiement par QR | `POST /api/merchant/payment-requests` (montant, description, articles, ticket) → `code` + `qrPayload`, `GET /{code}`, `GET /`, `POST /{code}/cancel` |

## Règles

- **Compte sans carte** : tout se consulte ; payer renvoie `CARTE_REQUISE` → commander une ZenCard (payée en mobile money, retirée au point choisi avec le code de retrait et une pièce d'identité ; la carte est alors liée au compte et le client choisit son PIN).
- **Commandes Bonici / Daba** : un panier par lieu, livraison ou retrait ; frais et délai **indicatifs** calculés sur la distance (paramètres `delivery.*` de la table `setting`) ; la carte est débitée à la commande, remboursée si le client annule avant l'acceptation ou si le commerce refuse.
- **Paiement par QR** : demande valable `qr.expiry_minutes` (5) ; débit idempotent (une même demande ne peut pas être payée deux fois).
- **Mobile money** : fournisseur simulé derrière `payments/MobileMoneyProvider` ; brancher le vrai agrégateur là.
- **SMS** : codes de vérification dans `sms_outbox` tant qu'aucun fournisseur n'est branché.

## Vérifié (3 décembre 2026)

50 vérifications de bout en bout avec le Station Manager réel (script Python non versionné) : catalogue, lieux par distance,
inscription et code SMS, mot de passe oublié, soldes et mouvements, achat débité, PIN faux refusé, commande Bonici
livrée (messages, états, notifications), annulation et refus remboursés, paiement par QR (caisse → client → payé,
double paiement refusé), recharge créditée, paiement refusé, commande de ZenCard jusqu'à la remise et au choix du PIN,
suppression du compte. Tests unitaires : `./mvnw test`.
