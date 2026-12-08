-- =====================================================================
-- Menu et restaurants Bonici repris du site bonici.africa refait (Bonici/web : prisma/data/menu.ts, transcrit des
-- menus PDF d'octobre 2026, et prisma/seed.ts pour les positions relevées sur Google Maps).
-- Remplace le menu provisoire (seul l'article « Autre » à montant libre existait).
-- =====================================================================

-- Tailles et parfums (pizza Moyenne / Grande, poisson Petit / Moyen / Grand, bières…) : un produit enfant par variante,
-- avec son prix ; le produit parent porte le nom, la photo et le prix le plus bas, et ne se commande pas lui-même.
ALTER TABLE product ADD COLUMN parent_id bigint REFERENCES product (id);
ALTER TABLE product ADD COLUMN variant text;
-- Lieux où le produit est servi (NULL = tous) : le Red Bull n'est servi qu'à Aného, Kara et Ramatou (menu B).
ALTER TABLE product ADD COLUMN place_codes text[];
CREATE INDEX product_parent ON product (parent_id);

-- ---------------------------------------------------------------- restaurants Bonici
UPDATE place SET name = 'Bonici AGOE 2 LIONS', district = 'Agoè 2 Lions', address = 'Carrefour 2 Lions, Agoè',
    latitude = 6.216525, longitude = 1.188609, phone = '+22892323232' WHERE code = 'BONICI-AGOE-2-LIONS';
UPDATE place SET district = 'Kanyikopé', address = 'Rond-point Ramatou, Kanyikopé',
    latitude = 6.155175, longitude = 1.296263, phone = '+22892656565' WHERE code = 'BONICI-RAMATOU';
UPDATE place SET district = 'Nyékonakpoè', address = 'Adjololo, Nyékonakpoè',
    latitude = 6.126062, longitude = 1.202598, phone = '+22893454545' WHERE code = 'BONICI-ADJOLOLO';
-- Position exacte de Tam Tam encore inconnue (le site Bonici ne l'a pas non plus) : position approximative gardée.
UPDATE place SET address = 'Adewi', phone = '+22892649999' WHERE code = 'BONICI-TAM-TAM';
-- « Ramatou Old » n'existe pas dans la liste des restaurants de Bonici.
UPDATE place SET active = false WHERE code = 'BONICI-RAMATOU-OLD';
INSERT INTO place (code, kind, name, city, district, address, latitude, longitude, phone, contact_name, opening_hours,
                   takes_orders, delivers, card_pickup) VALUES
    ('BONICI-ANEHO-KPOTA', 'BONICI', 'Bonici ANEHO KPOTA', 'Aného',   'Kpota', 'Kpota, Aného', 6.227168, 1.587809, '+22892515151', 'Responsable Bonici Aného', 'Tous les jours, 10 h - 23 h', true, true, false),
    ('BONICI-KPALIME',     'BONICI', 'Bonici KPALIME',     'Kpalimé', NULL,    'Kpalimé',      6.894087, 0.638646, '+22892139191', 'Responsable Bonici Kpalimé', 'Tous les jours, 10 h - 23 h', true, true, false),
    ('BONICI-KARA',        'BONICI', 'Bonici KARA',        'Kara',    NULL,    'Kara',         9.559632, 1.192623, '+22893717171', 'Responsable Bonici Kara', 'Tous les jours, 10 h - 23 h', true, true, false);

-- ---------------------------------------------------------------- rubriques du menu
-- Rubriques de l'ancienne application absentes du vrai menu.
UPDATE category SET active = false WHERE code IN ('BON-DEJEUNER', 'BON-BOISSONS', 'BON-COIN-LOCAL');

UPDATE category SET name = 'Pizzas', subtitle = 'Pizza Bonici, Pizza Royale poulet, Pizza Royale jambon…', sort = 1 WHERE code = 'BON-PIZZAS';

UPDATE category SET name = 'Burgers', subtitle = 'Cheese burger, Double cheese, Bonici burger…', sort = 2 WHERE code = 'BON-BURGERS';

UPDATE category SET name = 'Sandwichs', subtitle = 'Sandwich viande, Sandwich poulet, Sandwich au thon…', sort = 3 WHERE code = 'BON-SANDWICH';

UPDATE category SET name = 'Chawarmas', subtitle = 'Chawarma viande, Chawarma poulet', sort = 4 WHERE code = 'BON-CHAWARMA';

INSERT INTO category (code, parent_id, name, subtitle, flow, place_kind, sort)
    SELECT 'BON-ENTREES', id, 'Entrées', 'Salade DIWA, Salade fermière', flow, place_kind, 5 FROM category WHERE code = 'BONICI';

INSERT INTO category (code, parent_id, name, subtitle, flow, place_kind, sort)
    SELECT 'BON-OEUFS', id, 'Nos œufs', 'Œuf au plat tourné', flow, place_kind, 6 FROM category WHERE code = 'BONICI';

UPDATE category SET name = 'Poulets croustillants', subtitle = 'Pilon de poulet avec frites', sort = 7 WHERE code = 'BON-CHICKEN';

INSERT INTO category (code, parent_id, name, subtitle, flow, place_kind, sort)
    SELECT 'BON-POULETS', id, 'Nos poulets', 'Demi poulet rôti, Poulet entier rôti, Cuisse de poulet', flow, place_kind, 8 FROM category WHERE code = 'BONICI';

INSERT INTO category (code, parent_id, name, subtitle, flow, place_kind, sort)
    SELECT 'BON-POISSONS', id, 'Nos poissons', 'Poisson entier braisé', flow, place_kind, 9 FROM category WHERE code = 'BONICI';

INSERT INTO category (code, parent_id, name, subtitle, flow, place_kind, sort)
    SELECT 'BON-GARNITURES', id, 'Garnitures', 'Supplément de garniture', flow, place_kind, 10 FROM category WHERE code = 'BONICI';

INSERT INTO category (code, parent_id, name, subtitle, flow, place_kind, sort)
    SELECT 'BON-PATES', id, 'Nos pâtes', 'Spaghetti à la viande de bœuf et légumes, Spaghetti au poulet, crème et champignons, Spaghetti bolognaise…', flow, place_kind, 11 FROM category WHERE code = 'BONICI';

INSERT INTO category (code, parent_id, name, subtitle, flow, place_kind, sort)
    SELECT 'BON-BOISSONS-CHAUDES', id, 'Boissons chaudes', 'Thé, Café expresso, Café au lait…', flow, place_kind, 12 FROM category WHERE code = 'BONICI';

INSERT INTO category (code, parent_id, name, subtitle, flow, place_kind, sort)
    SELECT 'BON-JUS', id, 'Jus frais', 'Jus frais, Taste Nature', flow, place_kind, 13 FROM category WHERE code = 'BONICI';

INSERT INTO category (code, parent_id, name, subtitle, flow, place_kind, sort)
    SELECT 'BON-COCKTAILS-SANS-ALCOOL', id, 'Cocktails sans alcool', 'Mojito light, Bora Bora, Jus Bonici…', flow, place_kind, 14 FROM category WHERE code = 'BONICI';

INSERT INTO category (code, parent_id, name, subtitle, flow, place_kind, sort)
    SELECT 'BON-COCKTAILS-AVEC-ALCOOL', id, 'Cocktails avec alcool', 'Mojito, Monaco, Sex on the Beach…', flow, place_kind, 15 FROM category WHERE code = 'BONICI';

INSERT INTO category (code, parent_id, name, subtitle, flow, place_kind, sort)
    SELECT 'BON-APERITIFS', id, 'Apéritifs', 'Shot Jägermeister, Red Bull', flow, place_kind, 16 FROM category WHERE code = 'BONICI';

INSERT INTO category (code, parent_id, name, subtitle, flow, place_kind, sort)
    SELECT 'BON-BOISSONS-IMPORTEES', id, 'Boissons importées', 'Boisson importée', flow, place_kind, 17 FROM category WHERE code = 'BONICI';

INSERT INTO category (code, parent_id, name, subtitle, flow, place_kind, sort)
    SELECT 'BON-SUCRERIES', id, 'Sucreries', 'Sucrerie', flow, place_kind, 18 FROM category WHERE code = 'BONICI';

INSERT INTO category (code, parent_id, name, subtitle, flow, place_kind, sort)
    SELECT 'BON-BIERES', id, 'Bières', 'Bière', flow, place_kind, 19 FROM category WHERE code = 'BONICI';

INSERT INTO category (code, parent_id, name, subtitle, flow, place_kind, sort)
    SELECT 'BON-EAUX', id, 'Eaux', 'Eau minérale, Eau gazeuse', flow, place_kind, 20 FROM category WHERE code = 'BONICI';

INSERT INTO category (code, parent_id, name, subtitle, flow, place_kind, sort)
    SELECT 'BON-AUTRE', id, 'Autre consommation', 'Un article absent du menu : précisez-le et saisissez le montant', flow, place_kind, 21
    FROM category WHERE code = 'BONICI';
UPDATE product SET category_id = (SELECT id FROM category WHERE code = 'BON-AUTRE')
    WHERE variable_price AND category_id = (SELECT id FROM category WHERE code = 'BON-PIZZAS');

-- ---------------------------------------------------------------- plats et boissons
-- Photos : illustrations génériques (licence Unsplash, voir public/assets/images/bonici/CREDITS.md).

INSERT INTO product (category_id, name, subtitle, description, price, images, place_codes, sort)
SELECT c.id, v.name, v.subtitle, v.description, v.price, v.images, CAST(v.places AS text[]), v.sort FROM (VALUES
    ('Pizza Bonici', 'Moyenne · Grande', 'Sauce tomate et crème fraîche, saucisson de DABA, poulet, oignon, poivron', 6000, ARRAY['bonici/pizza-bonici.jpg'], NULL, 1),
    ('Pizza Royale poulet', 'Moyenne · Grande', 'Sauce tomate, champignons, poulet, olive noire, emmental, mozzarella', 5000, ARRAY['bonici/pizza-royale-poulet.jpg'], NULL, 2),
    ('Pizza Royale jambon', 'Moyenne · Grande', 'Sauce tomate, champignons, jambon de dinde, olive noire, emmental, mozzarella', 5000, ARRAY['bonici/pizza-royale-jambon.jpg'], NULL, 3),
    ('Pizza Reine', 'Moyenne · Grande', 'Sauce tomate, champignons, jambon de dinde, bacon, olive noire, emmental, mozzarella', 6000, ARRAY['bonici/pizza-reine.jpg'], NULL, 4),
    ('Pizza Bolognaise', 'Moyenne · Grande', 'Sauce tomate, champignons, jambon de dinde, bacon, olive noire, emmental, mozzarella', 4500, ARRAY['bonici/pizza-bolognaise.jpg'], NULL, 5),
    ('Pizza Margherita', 'Moyenne · Grande', 'Sauce tomate, olive noire, emmental, mozzarella', 3500, ARRAY['bonici/pizza-margherita.jpg'], NULL, 6),
    ('Pizza Fruits de mer', 'Moyenne · Grande', 'Sauce crème, fromage, oignon haché, crevettes, calamar, poisson', 6500, ARRAY['bonici/pizza-fruits-de-mer.jpg'], NULL, 7),
    ('Chef Pizza', NULL, 'La recette du chef : demandez-la au restaurant', 7000, ARRAY['bonici/chef-pizza.jpg'], NULL, 8)
) AS v (name, subtitle, description, price, images, places, sort) JOIN category c ON c.code = 'BON-PIZZAS';

INSERT INTO product (category_id, parent_id, name, variant, description, price, images, sort)
SELECT p.category_id, p.id, p.name, v.label, p.description, v.price, p.images, v.sort FROM product p
JOIN category c ON c.id = p.category_id AND c.code = 'BON-PIZZAS'
CROSS JOIN (VALUES ('Moyenne', 6000, 1), ('Grande', 6500, 2)) AS v (label, price, sort) WHERE p.name = 'Pizza Bonici' AND p.parent_id IS NULL;

INSERT INTO product (category_id, parent_id, name, variant, description, price, images, sort)
SELECT p.category_id, p.id, p.name, v.label, p.description, v.price, p.images, v.sort FROM product p
JOIN category c ON c.id = p.category_id AND c.code = 'BON-PIZZAS'
CROSS JOIN (VALUES ('Moyenne', 5000, 1), ('Grande', 5500, 2)) AS v (label, price, sort) WHERE p.name = 'Pizza Royale poulet' AND p.parent_id IS NULL;

INSERT INTO product (category_id, parent_id, name, variant, description, price, images, sort)
SELECT p.category_id, p.id, p.name, v.label, p.description, v.price, p.images, v.sort FROM product p
JOIN category c ON c.id = p.category_id AND c.code = 'BON-PIZZAS'
CROSS JOIN (VALUES ('Moyenne', 5000, 1), ('Grande', 5500, 2)) AS v (label, price, sort) WHERE p.name = 'Pizza Royale jambon' AND p.parent_id IS NULL;

INSERT INTO product (category_id, parent_id, name, variant, description, price, images, sort)
SELECT p.category_id, p.id, p.name, v.label, p.description, v.price, p.images, v.sort FROM product p
JOIN category c ON c.id = p.category_id AND c.code = 'BON-PIZZAS'
CROSS JOIN (VALUES ('Moyenne', 6000, 1), ('Grande', 6500, 2)) AS v (label, price, sort) WHERE p.name = 'Pizza Reine' AND p.parent_id IS NULL;

INSERT INTO product (category_id, parent_id, name, variant, description, price, images, sort)
SELECT p.category_id, p.id, p.name, v.label, p.description, v.price, p.images, v.sort FROM product p
JOIN category c ON c.id = p.category_id AND c.code = 'BON-PIZZAS'
CROSS JOIN (VALUES ('Moyenne', 4500, 1), ('Grande', 5000, 2)) AS v (label, price, sort) WHERE p.name = 'Pizza Bolognaise' AND p.parent_id IS NULL;

INSERT INTO product (category_id, parent_id, name, variant, description, price, images, sort)
SELECT p.category_id, p.id, p.name, v.label, p.description, v.price, p.images, v.sort FROM product p
JOIN category c ON c.id = p.category_id AND c.code = 'BON-PIZZAS'
CROSS JOIN (VALUES ('Moyenne', 3500, 1), ('Grande', 4000, 2)) AS v (label, price, sort) WHERE p.name = 'Pizza Margherita' AND p.parent_id IS NULL;

INSERT INTO product (category_id, parent_id, name, variant, description, price, images, sort)
SELECT p.category_id, p.id, p.name, v.label, p.description, v.price, p.images, v.sort FROM product p
JOIN category c ON c.id = p.category_id AND c.code = 'BON-PIZZAS'
CROSS JOIN (VALUES ('Moyenne', 6500, 1), ('Grande', 7000, 2)) AS v (label, price, sort) WHERE p.name = 'Pizza Fruits de mer' AND p.parent_id IS NULL;

INSERT INTO product (category_id, name, subtitle, description, price, images, place_codes, sort)
SELECT c.id, v.name, v.subtitle, v.description, v.price, v.images, CAST(v.places AS text[]), v.sort FROM (VALUES
    ('Cheese burger', NULL, 'Pain burger, tomate, laitue, oignon, sauce burger, steak, cheddar', 2000, ARRAY['bonici/cheese-burger.jpg'], NULL, 1),
    ('Double cheese', NULL, 'Pain burger, tomate, laitue, oignon, sauce burger, 2 steaks, 2 cheddars', 3500, ARRAY['bonici/double-cheese.jpg'], NULL, 2),
    ('Bonici burger', NULL, 'Pain burger, carotte, chou, mayo, steak, cheddar', 2000, ARRAY['bonici/bonici-burger.jpg'], NULL, 3),
    ('Burger', NULL, NULL, 1500, ARRAY['bonici/burger.jpg'], NULL, 4)
) AS v (name, subtitle, description, price, images, places, sort) JOIN category c ON c.code = 'BON-BURGERS';

INSERT INTO product (category_id, name, subtitle, description, price, images, place_codes, sort)
SELECT c.id, v.name, v.subtitle, v.description, v.price, v.images, CAST(v.places AS text[]), v.sort FROM (VALUES
    ('Sandwich viande', NULL, 'Oignon, viande hachée, curry, sauce vinaigrette', 2000, ARRAY['bonici/sandwich-viande.jpg'], NULL, 1),
    ('Sandwich poulet', NULL, 'Laitue, chiffonnade de poulet, tomate, œuf dur, sauce vinaigrette', 2000, ARRAY['bonici/sandwich-poulet.jpg'], NULL, 2),
    ('Sandwich au thon', NULL, NULL, 2000, ARRAY['bonici/sandwich-thon.jpg'], NULL, 3),
    ('Sandwich poisson', NULL, NULL, 1500, ARRAY['bonici/sandwich-poisson.jpg'], NULL, 4)
) AS v (name, subtitle, description, price, images, places, sort) JOIN category c ON c.code = 'BON-SANDWICH';

INSERT INTO product (category_id, name, subtitle, description, price, images, place_codes, sort)
SELECT c.id, v.name, v.subtitle, v.description, v.price, v.images, CAST(v.places AS text[]), v.sort FROM (VALUES
    ('Chawarma viande', NULL, 'Pain chawarma, chou, carotte, viande de bœuf, sauce', 1500, ARRAY['bonici/chawarma-viande.jpg'], NULL, 1),
    ('Chawarma poulet', NULL, 'Pain chawarma, chou, carotte, poulet, sauce', 1500, ARRAY['bonici/chawarma-poulet.jpg'], NULL, 2)
) AS v (name, subtitle, description, price, images, places, sort) JOIN category c ON c.code = 'BON-CHAWARMA';

INSERT INTO product (category_id, name, subtitle, description, price, images, place_codes, sort)
SELECT c.id, v.name, v.subtitle, v.description, v.price, v.images, CAST(v.places AS text[]), v.sort FROM (VALUES
    ('Salade DIWA', NULL, NULL, 2500, ARRAY['bonici/salade-diwa.jpg'], NULL, 1),
    ('Salade fermière', NULL, NULL, 2500, ARRAY['bonici/salade-fermiere.jpg'], NULL, 2)
) AS v (name, subtitle, description, price, images, places, sort) JOIN category c ON c.code = 'BON-ENTREES';

INSERT INTO product (category_id, name, subtitle, description, price, images, place_codes, sort)
SELECT c.id, v.name, v.subtitle, v.description, v.price, v.images, CAST(v.places AS text[]), v.sort FROM (VALUES
    ('Œuf au plat tourné', NULL, NULL, 2000, ARRAY['bonici/oeuf.jpg'], NULL, 1)
) AS v (name, subtitle, description, price, images, places, sort) JOIN category c ON c.code = 'BON-OEUFS';

INSERT INTO product (category_id, name, subtitle, description, price, images, place_codes, sort)
SELECT c.id, v.name, v.subtitle, v.description, v.price, v.images, CAST(v.places AS text[]), v.sort FROM (VALUES
    ('Pilon de poulet avec frites', NULL, NULL, 3500, ARRAY['bonici/pilon-frites.jpg'], NULL, 1)
) AS v (name, subtitle, description, price, images, places, sort) JOIN category c ON c.code = 'BON-CHICKEN';

INSERT INTO product (category_id, name, subtitle, description, price, images, place_codes, sort)
SELECT c.id, v.name, v.subtitle, v.description, v.price, v.images, CAST(v.places AS text[]), v.sort FROM (VALUES
    ('Demi poulet rôti', NULL, NULL, 3500, ARRAY['bonici/demi-poulet.jpg'], NULL, 1),
    ('Poulet entier rôti', NULL, NULL, 6500, ARRAY['bonici/poulet-entier.jpg'], NULL, 2),
    ('Cuisse de poulet', NULL, NULL, 3000, ARRAY['bonici/cuisse-poulet.jpg'], NULL, 3)
) AS v (name, subtitle, description, price, images, places, sort) JOIN category c ON c.code = 'BON-POULETS';

INSERT INTO product (category_id, name, subtitle, description, price, images, place_codes, sort)
SELECT c.id, v.name, v.subtitle, v.description, v.price, v.images, CAST(v.places AS text[]), v.sort FROM (VALUES
    ('Poisson entier braisé', 'Petit · Moyen · Grand', NULL, 5000, ARRAY['bonici/poisson-braise.jpg'], NULL, 1)
) AS v (name, subtitle, description, price, images, places, sort) JOIN category c ON c.code = 'BON-POISSONS';

INSERT INTO product (category_id, parent_id, name, variant, description, price, images, sort)
SELECT p.category_id, p.id, p.name, v.label, p.description, v.price, p.images, v.sort FROM product p
JOIN category c ON c.id = p.category_id AND c.code = 'BON-POISSONS'
CROSS JOIN (VALUES ('Petit', 5000, 1), ('Moyen', 7000, 2), ('Grand', 10000, 3)) AS v (label, price, sort) WHERE p.name = 'Poisson entier braisé' AND p.parent_id IS NULL;

INSERT INTO product (category_id, name, subtitle, description, price, images, place_codes, sort)
SELECT c.id, v.name, v.subtitle, v.description, v.price, v.images, CAST(v.places AS text[]), v.sort FROM (VALUES
    ('Supplément de garniture', 'Riz pilaf · Aloco · Pommes sautées · Pommes frites · Riz au gras · Légumes sautés', 'Une portion de garniture en plus : riz pilaf, aloco, pommes sautées, pommes frites, riz au gras ou légumes sautés', 1000, ARRAY['bonici/garniture.jpg'], NULL, 1)
) AS v (name, subtitle, description, price, images, places, sort) JOIN category c ON c.code = 'BON-GARNITURES';

INSERT INTO product (category_id, parent_id, name, variant, description, price, images, sort)
SELECT p.category_id, p.id, p.name, v.label, p.description, v.price, p.images, v.sort FROM product p
JOIN category c ON c.id = p.category_id AND c.code = 'BON-GARNITURES'
CROSS JOIN (VALUES ('Riz pilaf', 1000, 1), ('Aloco', 1000, 2), ('Pommes sautées', 1000, 3), ('Pommes frites', 1000, 4), ('Riz au gras', 1000, 5), ('Légumes sautés', 1000, 6)) AS v (label, price, sort) WHERE p.name = 'Supplément de garniture' AND p.parent_id IS NULL;

INSERT INTO product (category_id, name, subtitle, description, price, images, place_codes, sort)
SELECT c.id, v.name, v.subtitle, v.description, v.price, v.images, CAST(v.places AS text[]), v.sort FROM (VALUES
    ('Spaghetti à la viande de bœuf et légumes', NULL, NULL, 2000, ARRAY['bonici/spaghetti-viande.jpg'], NULL, 1),
    ('Spaghetti au poulet, crème et champignons', NULL, 'Crème fraîche, émincé de poulet, champignons, curry', 2500, ARRAY['bonici/spaghetti-poulet.jpg'], NULL, 2),
    ('Spaghetti bolognaise', NULL, 'Carottes, oignons, poivrons, sauce tomate et viande hachée', 2500, ARRAY['bonici/spaghetti-bolognaise.jpg'], NULL, 3),
    ('Spaghetti omelette', NULL, NULL, 2000, ARRAY['bonici/spaghetti-omelette.jpg'], NULL, 4)
) AS v (name, subtitle, description, price, images, places, sort) JOIN category c ON c.code = 'BON-PATES';

INSERT INTO product (category_id, name, subtitle, description, price, images, place_codes, sort)
SELECT c.id, v.name, v.subtitle, v.description, v.price, v.images, CAST(v.places AS text[]), v.sort FROM (VALUES
    ('Thé', 'Vert · Jaune · Verveine', NULL, 500, ARRAY['bonici/the.jpg'], NULL, 1),
    ('Café expresso', NULL, NULL, 1000, ARRAY['bonici/expresso.jpg'], NULL, 2),
    ('Café au lait', NULL, NULL, 1500, ARRAY['bonici/cafe-au-lait.jpg'], NULL, 3),
    ('Cappuccino', NULL, NULL, 1500, ARRAY['bonici/cappuccino.jpg'], NULL, 4)
) AS v (name, subtitle, description, price, images, places, sort) JOIN category c ON c.code = 'BON-BOISSONS-CHAUDES';

INSERT INTO product (category_id, parent_id, name, variant, description, price, images, sort)
SELECT p.category_id, p.id, p.name, v.label, p.description, v.price, p.images, v.sort FROM product p
JOIN category c ON c.id = p.category_id AND c.code = 'BON-BOISSONS-CHAUDES'
CROSS JOIN (VALUES ('Vert', 500, 1), ('Jaune', 500, 2), ('Verveine', 500, 3)) AS v (label, price, sort) WHERE p.name = 'Thé' AND p.parent_id IS NULL;

INSERT INTO product (category_id, name, subtitle, description, price, images, place_codes, sort)
SELECT c.id, v.name, v.subtitle, v.description, v.price, v.images, CAST(v.places AS text[]), v.sort FROM (VALUES
    ('Jus frais', 'Orange · Ananas · Bissap · Gingembre · Pastèque', NULL, 1000, ARRAY['bonici/jus-frais.jpg'], NULL, 1),
    ('Taste Nature', '0,5 L · 1 L', NULL, 2000, ARRAY['bonici/taste-nature.jpg'], NULL, 2)
) AS v (name, subtitle, description, price, images, places, sort) JOIN category c ON c.code = 'BON-JUS';

INSERT INTO product (category_id, parent_id, name, variant, description, price, images, sort)
SELECT p.category_id, p.id, p.name, v.label, p.description, v.price, p.images, v.sort FROM product p
JOIN category c ON c.id = p.category_id AND c.code = 'BON-JUS'
CROSS JOIN (VALUES ('Orange', 1000, 1), ('Ananas', 1000, 2), ('Bissap', 1000, 3), ('Gingembre', 1000, 4), ('Pastèque', 1000, 5)) AS v (label, price, sort) WHERE p.name = 'Jus frais' AND p.parent_id IS NULL;

INSERT INTO product (category_id, parent_id, name, variant, description, price, images, sort)
SELECT p.category_id, p.id, p.name, v.label, p.description, v.price, p.images, v.sort FROM product p
JOIN category c ON c.id = p.category_id AND c.code = 'BON-JUS'
CROSS JOIN (VALUES ('0,5 L', 2000, 1), ('1 L', 3000, 2)) AS v (label, price, sort) WHERE p.name = 'Taste Nature' AND p.parent_id IS NULL;

INSERT INTO product (category_id, name, subtitle, description, price, images, place_codes, sort)
SELECT c.id, v.name, v.subtitle, v.description, v.price, v.images, CAST(v.places AS text[]), v.sort FROM (VALUES
    ('Mojito light', NULL, 'Feuille de menthe, tranche de citron, sucre de canne, soda', 2500, ARRAY['bonici/mojito-light.jpg'], NULL, 1),
    ('Bora Bora', NULL, 'Jus d''ananas, jus de citron, jus de fruit de la passion, sirop de grenadine', 2500, ARRAY['bonici/bora-bora.jpg'], NULL, 2),
    ('Jus Bonici', NULL, 'Jus d''orange, jus de pastèque, sirop de fraise', 2000, ARRAY['bonici/jus-bonici.jpg'], NULL, 3),
    ('Ginger Milk', NULL, 'Jus de gingembre, jus d''ananas, lait concentré, poudre de cannelle', 2000, ARRAY['bonici/ginger-milk.jpg'], NULL, 4),
    ('Ice chocolate', NULL, 'Café, poudre de cacao, lait liquide, glaçons', 2000, ARRAY['bonici/ice-chocolate.jpg'], NULL, 5)
) AS v (name, subtitle, description, price, images, places, sort) JOIN category c ON c.code = 'BON-COCKTAILS-SANS-ALCOOL';

INSERT INTO product (category_id, name, subtitle, description, price, images, place_codes, sort)
SELECT c.id, v.name, v.subtitle, v.description, v.price, v.images, CAST(v.places AS text[]), v.sort FROM (VALUES
    ('Mojito', NULL, 'Feuille de menthe, tranche de citron, sucre de canne, rhum blanc, soda', 3500, ARRAY['bonici/mojito.jpg'], NULL, 1),
    ('Monaco', NULL, 'Bière brune, soda, sirop de grenadine', 2000, ARRAY['bonici/monaco.jpg'], NULL, 2),
    ('Sex on the Beach', NULL, 'Vodka, liqueur de pêche, jus de fruit de la passion, sirop de grenadine', 3500, ARRAY['bonici/sex-on-the-beach.jpg'], NULL, 3),
    ('Douceur du diable', NULL, 'Gingembre, lait de coco, curaçao bleu, rhum blanc', 3500, ARRAY['bonici/douceur-du-diable.jpg'], NULL, 4)
) AS v (name, subtitle, description, price, images, places, sort) JOIN category c ON c.code = 'BON-COCKTAILS-AVEC-ALCOOL';

INSERT INTO product (category_id, name, subtitle, description, price, images, place_codes, sort)
SELECT c.id, v.name, v.subtitle, v.description, v.price, v.images, CAST(v.places AS text[]), v.sort FROM (VALUES
    ('Shot Jägermeister', NULL, NULL, 1500, ARRAY['bonici/shot.jpg'], NULL, 1),
    ('Red Bull', 'Servi à Aného, Kara et Ramatou', NULL, 1500, ARRAY['bonici/energy-drink.jpg'], ARRAY['BONICI-ANEHO-KPOTA', 'BONICI-KARA', 'BONICI-RAMATOU'], 2)
) AS v (name, subtitle, description, price, images, places, sort) JOIN category c ON c.code = 'BON-APERITIFS';

INSERT INTO product (category_id, name, subtitle, description, price, images, place_codes, sort)
SELECT c.id, v.name, v.subtitle, v.description, v.price, v.images, CAST(v.places AS text[]), v.sort FROM (VALUES
    ('Boisson importée', 'Heineken · Desperados · Smirnoff', NULL, 1500, ARRAY['bonici/bieres-importees.jpg'], NULL, 1)
) AS v (name, subtitle, description, price, images, places, sort) JOIN category c ON c.code = 'BON-BOISSONS-IMPORTEES';

INSERT INTO product (category_id, parent_id, name, variant, description, price, images, sort)
SELECT p.category_id, p.id, p.name, v.label, p.description, v.price, p.images, v.sort FROM product p
JOIN category c ON c.id = p.category_id AND c.code = 'BON-BOISSONS-IMPORTEES'
CROSS JOIN (VALUES ('Heineken', 1500, 1), ('Desperados', 1500, 2), ('Smirnoff', 1500, 3)) AS v (label, price, sort) WHERE p.name = 'Boisson importée' AND p.parent_id IS NULL;

INSERT INTO product (category_id, name, subtitle, description, price, images, place_codes, sort)
SELECT c.id, v.name, v.subtitle, v.description, v.price, v.images, CAST(v.places AS text[]), v.sort FROM (VALUES
    ('Sucrerie', 'Lakta · Youzou · Chap Cola · Chap Limonade · World Cola · Youki Orange · Sport Actif · Tonic · Pompom · Cocktail de fruits · Chap Cocktail · Chap Lemon', NULL, 600, ARRAY['bonici/sucreries.jpg'], NULL, 1)
) AS v (name, subtitle, description, price, images, places, sort) JOIN category c ON c.code = 'BON-SUCRERIES';

INSERT INTO product (category_id, parent_id, name, variant, description, price, images, sort)
SELECT p.category_id, p.id, p.name, v.label, p.description, v.price, p.images, v.sort FROM product p
JOIN category c ON c.id = p.category_id AND c.code = 'BON-SUCRERIES'
CROSS JOIN (VALUES ('Lakta', 600, 1), ('Youzou', 600, 2), ('Chap Cola', 600, 3), ('Chap Limonade', 600, 4), ('World Cola', 600, 5), ('Youki Orange', 600, 6), ('Sport Actif', 600, 7), ('Tonic', 600, 8), ('Pompom', 600, 9), ('Cocktail de fruits', 600, 10), ('Chap Cocktail', 600, 11), ('Chap Lemon', 600, 12)) AS v (label, price, sort) WHERE p.name = 'Sucrerie' AND p.parent_id IS NULL;

INSERT INTO product (category_id, name, subtitle, description, price, images, place_codes, sort)
SELECT c.id, v.name, v.subtitle, v.description, v.price, v.images, CAST(v.places AS text[]), v.sort FROM (VALUES
    ('Bière', 'Beaufort · Djama Panaché · Djama Lager · Djama Pilsner · Lager · Pils · Guinness · Chill', NULL, 800, ARRAY['bonici/bieres.jpg'], NULL, 1)
) AS v (name, subtitle, description, price, images, places, sort) JOIN category c ON c.code = 'BON-BIERES';

INSERT INTO product (category_id, parent_id, name, variant, description, price, images, sort)
SELECT p.category_id, p.id, p.name, v.label, p.description, v.price, p.images, v.sort FROM product p
JOIN category c ON c.id = p.category_id AND c.code = 'BON-BIERES'
CROSS JOIN (VALUES ('Beaufort', 800, 1), ('Djama Panaché', 800, 2), ('Djama Lager', 800, 3), ('Djama Pilsner', 800, 4), ('Lager', 800, 5), ('Pils', 800, 6), ('Guinness', 800, 7), ('Chill', 800, 8)) AS v (label, price, sort) WHERE p.name = 'Bière' AND p.parent_id IS NULL;

INSERT INTO product (category_id, name, subtitle, description, price, images, place_codes, sort)
SELECT c.id, v.name, v.subtitle, v.description, v.price, v.images, CAST(v.places AS text[]), v.sort FROM (VALUES
    ('Eau minérale', '0,5 L · 1,5 L', NULL, 500, ARRAY['bonici/eau-minerale.jpg'], NULL, 1),
    ('Eau gazeuse', NULL, NULL, 1500, ARRAY['bonici/eau-gazeuse.jpg'], NULL, 2)
) AS v (name, subtitle, description, price, images, places, sort) JOIN category c ON c.code = 'BON-EAUX';

INSERT INTO product (category_id, parent_id, name, variant, description, price, images, sort)
SELECT p.category_id, p.id, p.name, v.label, p.description, v.price, p.images, v.sort FROM product p
JOIN category c ON c.id = p.category_id AND c.code = 'BON-EAUX'
CROSS JOIN (VALUES ('0,5 L', 500, 1), ('1,5 L', 1000, 2)) AS v (label, price, sort) WHERE p.name = 'Eau minérale' AND p.parent_id IS NULL;

