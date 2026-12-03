-- =====================================================================
-- ZenFamili : application client du groupe ZENER (3 décembre 2026).
-- Comptes clients (téléphone + mot de passe, ZenCard facultative), catalogue, lieux (Oasis, Bonici, Daba,
-- points de vente), commandes de ZenCard avec retrait, achats, commandes Bonici / Daba avec livraison et
-- messagerie, paiement par QR, recharges mobile money. Les ZenCards et leurs soldes restent au ZENER
-- Station Manager (API partenaire) : ici, seuls leurs numéros, liés aux comptes.
-- Montants en FCFA entiers.
-- =====================================================================

CREATE TABLE setting (
    key   text PRIMARY KEY,
    value text NOT NULL
);

-- ---------------------------------------------------------------- comptes
CREATE TABLE account (
    id                bigserial PRIMARY KEY,
    first_name        text NOT NULL,
    last_name         text NOT NULL,
    phone             text NOT NULL UNIQUE,          -- format +228XXXXXXXX
    email             text UNIQUE,
    password_hash     text NOT NULL,
    phone_verified_at timestamptz,
    last_login_at     timestamptz,
    deleted_at        timestamptz,                   -- compte supprimé (données personnelles effacées)
    created_at        timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE otp_code (
    id         bigserial PRIMARY KEY,
    phone      text NOT NULL,
    purpose    text NOT NULL CHECK (purpose IN ('INSCRIPTION', 'MOT_DE_PASSE', 'TELEPHONE')),
    code_hash  text NOT NULL,
    attempts   int NOT NULL DEFAULT 0,
    expires_at timestamptz NOT NULL,
    used_at    timestamptz,
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX otp_code_phone ON otp_code (phone, purpose, created_at DESC);

-- SMS à envoyer (simulés tant qu'aucun fournisseur n'est branché)
CREATE TABLE sms_outbox (
    id         bigserial PRIMARY KEY,
    phone      text NOT NULL,
    body       text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    sent_at    timestamptz
);

-- ---------------------------------------------------------------- lieux et commerçants
CREATE TABLE place (
    id                 bigserial PRIMARY KEY,
    code               text NOT NULL UNIQUE,
    kind               text NOT NULL CHECK (kind IN ('OASIS', 'BONICI', 'DABA', 'PDV')),
    name               text NOT NULL,
    city               text NOT NULL,
    district           text,
    address            text,
    latitude           numeric(9, 6),
    longitude          numeric(9, 6),
    phone              text,
    whatsapp           text,
    contact_name       text,                         -- personne en charge (commandes, messages)
    opening_hours      text,
    takes_orders       boolean NOT NULL DEFAULT false, -- reçoit les commandes Bonici / Daba
    delivers           boolean NOT NULL DEFAULT false, -- propose la livraison
    card_pickup        boolean NOT NULL DEFAULT false, -- remet les ZenCards commandées
    terminal_key_hash  text,                         -- clé de la caisse (demandes de paiement par QR)
    active             boolean NOT NULL DEFAULT true
);

CREATE TABLE merchant_user (
    id            bigserial PRIMARY KEY,
    place_id      bigint NOT NULL REFERENCES place (id),
    name          text NOT NULL,
    email         text NOT NULL UNIQUE,
    password_hash text NOT NULL,
    active        boolean NOT NULL DEFAULT true,
    created_at    timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------- catalogue
CREATE TABLE category (
    id        bigserial PRIMARY KEY,
    code      text NOT NULL UNIQUE,
    parent_id bigint REFERENCES category (id),
    name      text NOT NULL,
    subtitle  text,
    image     text,
    -- ACHAT : achat payé par carte ; REPAS : panier Bonici / Daba (livraison ou retrait) ; CARTE : commande de ZenCard
    flow      text NOT NULL DEFAULT 'ACHAT' CHECK (flow IN ('ACHAT', 'REPAS', 'CARTE')),
    place_kind text CHECK (place_kind IN ('BONICI', 'DABA')),
    sort      int NOT NULL DEFAULT 0,
    active    boolean NOT NULL DEFAULT true
);

CREATE TABLE product (
    id             bigserial PRIMARY KEY,
    category_id    bigint NOT NULL REFERENCES category (id),
    name           text NOT NULL,
    subtitle       text,
    description    text,
    price          bigint NOT NULL CHECK (price >= 0),
    unit           text,                         -- « Litre » pour le carburant
    images         text[] NOT NULL DEFAULT '{}',
    variable_price boolean NOT NULL DEFAULT false, -- montant saisi par le client (« Autre » chez Bonici)
    sort           int NOT NULL DEFAULT 0,
    active         boolean NOT NULL DEFAULT true
);
CREATE INDEX product_category ON product (category_id, sort);

-- ---------------------------------------------------------------- cartes et adresses du client
CREATE TABLE linked_card (
    id          bigserial PRIMARY KEY,
    account_id  bigint NOT NULL REFERENCES account (id),
    card_number text NOT NULL,                    -- ZenCard du Station Manager (12 chiffres)
    label       text,
    linked_at   timestamptz NOT NULL DEFAULT now(),
    UNIQUE (account_id, card_number)
);

CREATE TABLE address (
    id         bigserial PRIMARY KEY,
    account_id bigint NOT NULL REFERENCES account (id),
    label      text NOT NULL,                     -- Maison, Bureau…
    district   text,
    landmark   text,                              -- repère : « derrière la pharmacie »
    latitude   numeric(9, 6) NOT NULL,
    longitude  numeric(9, 6) NOT NULL,
    phone      text,
    is_default boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------- paiements mobile money
CREATE TABLE payment (
    id             bigserial PRIMARY KEY,
    uuid           uuid NOT NULL UNIQUE,
    account_id     bigint NOT NULL REFERENCES account (id),
    provider       text NOT NULL CHECK (provider IN ('MOOV', 'MIXX')),
    phone          text NOT NULL,
    amount         bigint NOT NULL CHECK (amount > 0),
    purpose        text NOT NULL CHECK (purpose IN ('COMMANDE_CARTE', 'RECHARGE')),
    purpose_id     bigint,                        -- commande de carte
    card_number    text,                          -- recharge
    status         text NOT NULL DEFAULT 'EN_ATTENTE' CHECK (status IN ('EN_ATTENTE', 'REUSSI', 'ECHOUE', 'EXPIRE', 'REMBOURSE')),
    provider_ref   text,
    failure_reason text,
    result         jsonb,                         -- suite donnée (recharge créditée, en validation…)
    expires_at     timestamptz NOT NULL,
    confirmed_at   timestamptz,
    created_at     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX payment_pending ON payment (status, expires_at);

-- ---------------------------------------------------------------- commandes de ZenCard
CREATE SEQUENCE ref_card_order_seq START 1001;
CREATE TABLE card_order (
    id              bigserial PRIMARY KEY,
    ref             text NOT NULL UNIQUE,         -- ZC-2026-1001
    account_id      bigint NOT NULL REFERENCES account (id),
    card_type       text NOT NULL,                -- CLASSIQUE, CLUB
    price           bigint NOT NULL,
    deposit         bigint NOT NULL DEFAULT 0,    -- carte Club : dépôt crédité sur la carte
    holder_name     text NOT NULL,
    holder_phone    text NOT NULL,
    id_doc_type     text NOT NULL,
    id_doc_number   text NOT NULL,
    pickup_place_id bigint NOT NULL REFERENCES place (id),
    status          text NOT NULL DEFAULT 'A_PAYER'
                    CHECK (status IN ('A_PAYER', 'PAYEE', 'EN_PREPARATION', 'PRETE', 'RETIREE', 'ANNULEE')),
    pickup_code     text NOT NULL,                -- code de retrait à 6 chiffres
    payment_id      bigint REFERENCES payment (id),
    card_number     text,                         -- carte remise
    handed_by       bigint REFERENCES merchant_user (id),
    cancel_reason   text,
    created_at      timestamptz NOT NULL DEFAULT now(),
    paid_at         timestamptz,
    ready_at        timestamptz,
    picked_up_at    timestamptz,
    cancelled_at    timestamptz
);
CREATE INDEX card_order_account ON card_order (account_id, created_at DESC);
CREATE INDEX card_order_place ON card_order (pickup_place_id, status);

-- ---------------------------------------------------------------- commandes (achats et repas)
CREATE SEQUENCE ref_order_seq START 1001;
CREATE TABLE app_order (
    id              bigserial PRIMARY KEY,
    ref             text NOT NULL UNIQUE,         -- CMD-2026-1001
    account_id      bigint NOT NULL REFERENCES account (id),
    kind            text NOT NULL CHECK (kind IN ('ACHAT', 'REPAS')),
    place_id        bigint REFERENCES place (id), -- restaurant / boutique (REPAS)
    mode            text CHECK (mode IN ('LIVRAISON', 'RETRAIT')),
    status          text NOT NULL CHECK (status IN ('PAYEE', 'ENVOYEE', 'ACCEPTEE', 'EN_PREPARATION', 'EN_LIVRAISON', 'PRETE',
                                                    'LIVREE', 'RETIREE', 'REFUSEE', 'ANNULEE')),
    card_number     text NOT NULL,
    items_total     bigint NOT NULL,
    delivery_fee    bigint NOT NULL DEFAULT 0,
    total           bigint NOT NULL,
    address_label   text,
    district        text,
    landmark        text,
    latitude        numeric(9, 6),
    longitude       numeric(9, 6),
    delivery_phone  text,
    distance_km     numeric(6, 2),
    eta_minutes     int,
    note            text,
    beneficiary     text,                         -- achat offert à quelqu'un
    charge_uuid     uuid NOT NULL UNIQUE,         -- débit de la carte au Station Manager
    refund_uuid     uuid,
    status_reason   text,
    created_at      timestamptz NOT NULL DEFAULT now(),
    updated_at      timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX app_order_account ON app_order (account_id, created_at DESC);
CREATE INDEX app_order_place ON app_order (place_id, status, created_at DESC);

CREATE TABLE app_order_item (
    id         bigserial PRIMARY KEY,
    order_id   bigint NOT NULL REFERENCES app_order (id) ON DELETE CASCADE,
    product_id bigint NOT NULL REFERENCES product (id),
    name       text NOT NULL,
    unit_price bigint NOT NULL,
    quantity   numeric(10, 2) NOT NULL CHECK (quantity > 0),
    amount     bigint NOT NULL,
    note       text
);

CREATE TABLE order_status_log (
    id               bigserial PRIMARY KEY,
    order_id         bigint NOT NULL REFERENCES app_order (id) ON DELETE CASCADE,
    status           text NOT NULL,
    note             text,
    merchant_user_id bigint REFERENCES merchant_user (id),
    at               timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE order_message (
    id               bigserial PRIMARY KEY,
    order_id         bigint NOT NULL REFERENCES app_order (id) ON DELETE CASCADE,
    sender           text NOT NULL CHECK (sender IN ('CLIENT', 'COMMERCE')),
    merchant_user_id bigint REFERENCES merchant_user (id),
    body             text NOT NULL,
    read_at          timestamptz,
    created_at       timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX order_message_order ON order_message (order_id, created_at);

-- ---------------------------------------------------------------- paiement par QR
CREATE TABLE payment_request (
    id               bigserial PRIMARY KEY,
    code             text NOT NULL UNIQUE,        -- 8 caractères, imprimés sous le QR
    place_id         bigint NOT NULL REFERENCES place (id),
    merchant_user_id bigint REFERENCES merchant_user (id), -- null : créée par la caisse (clé)
    amount           bigint NOT NULL CHECK (amount > 0),
    description      text,
    items            jsonb,                       -- détail envoyé par la caisse
    cashier_ref      text,                        -- référence du ticket de caisse
    status           text NOT NULL DEFAULT 'EN_ATTENTE' CHECK (status IN ('EN_ATTENTE', 'PAYEE', 'EXPIREE', 'ANNULEE')),
    expires_at       timestamptz NOT NULL,
    account_id       bigint REFERENCES account (id),
    card_number      text,
    charge_uuid      uuid NOT NULL UNIQUE,
    paid_at          timestamptz,
    created_at       timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX payment_request_place ON payment_request (place_id, created_at DESC);

-- ---------------------------------------------------------------- notifications
CREATE TABLE notification (
    id         bigserial PRIMARY KEY,
    account_id bigint NOT NULL REFERENCES account (id),
    kind       text NOT NULL,
    title      text NOT NULL,
    body       text,
    link       text,                              -- écran de l'application : commande, carte…
    read_at    timestamptz,
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX notification_account ON notification (account_id, created_at DESC);

INSERT INTO setting (key, value) VALUES
    ('delivery.base_fee', '500'),          -- frais de livraison indicatifs : base
    ('delivery.fee_per_km', '150'),        -- + par kilomètre (arrondi à 50 F)
    ('delivery.max_km', '15'),             -- au-delà : livraison impossible
    ('delivery.prep_minutes', '20'),       -- préparation
    ('delivery.speed_kmh', '20'),          -- vitesse moyenne d'un livreur en ville
    ('payment.timeout_minutes', '3'),      -- paiement mobile money à confirmer sur le téléphone
    ('qr.expiry_minutes', '5'),            -- demande de paiement par QR
    ('otp.ttl_minutes', '10'),
    ('card_order.unpaid_hours', '24');     -- commande de carte non payée : annulée
