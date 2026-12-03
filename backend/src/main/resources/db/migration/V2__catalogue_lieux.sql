-- =====================================================================
-- Catalogue et lieux repris de l'application ZenFamili d'origine (vidéo du 3 décembre 2026) :
-- noms et prix tels qu'affichés. Les positions GPS des lieux sont APPROXIMATIVES (quartiers de Lomé) :
-- à remplacer par les coordonnées réelles avant la mise en service.
-- =====================================================================

INSERT INTO place (code, kind, name, city, district, latitude, longitude, phone, contact_name, opening_hours,
                   takes_orders, delivers, card_pickup) VALUES
    ('OASIS-AGOE-2-LIONS',   'OASIS',  'Oasis AGOE 2 LIONS',         'Lomé',     'Agoè 2 Lions', 6.226500, 1.209700, NULL, NULL, 'Tous les jours, 6 h - 22 h', false, false, true),
    ('BONICI-AGOE-2-LIONS',  'BONICI', 'Bonici AGOE 2 LIONS',        'Lomé',     'Agoè 2 Lions', 6.226100, 1.210300, NULL, 'Responsable Bonici Agoè', 'Tous les jours, 10 h - 23 h', true, true, false),
    ('DABA-AGOE',            'DABA',   'Point de Vente DABA AGOE',   'Lomé',     'Agoè',         6.230200, 1.205400, NULL, 'Responsable Daba Agoè', 'Lun - sam, 8 h - 20 h', true, true, false),
    ('OASIS-TELESSOU',       'OASIS',  'Oasis TELESSOU',             'Lomé',     'Telessou',     6.200900, 1.236800, NULL, NULL, 'Tous les jours, 6 h - 22 h', false, false, true),
    ('OASIS-TAM-TAM',        'OASIS',  'Oasis TAM-TAM',              'Lomé',     'Adewi',        6.187100, 1.199300, NULL, NULL, 'Tous les jours, 6 h - 22 h', false, false, true),
    ('BONICI-TAM-TAM',       'BONICI', 'Bonici TAM-TAM',             'Lomé',     'Adewi',        6.186800, 1.199900, NULL, 'Responsable Bonici Tam-Tam', 'Tous les jours, 10 h - 23 h', true, true, false),
    ('OASIS-LYCEE-FRANCAIS', 'OASIS',  'Oasis LYCEE FRANCAIS',       'Lomé',     'Adjololo',     6.151200, 1.231900, NULL, NULL, 'Tous les jours, 6 h - 22 h', false, false, true),
    ('BONICI-ADJOLOLO',      'BONICI', 'Bonici ADJOLOLO',            'Lomé',     'Adjololo',     6.150700, 1.232600, NULL, 'Responsable Bonici Adjololo', 'Tous les jours, 10 h - 23 h', true, true, false),
    ('OASIS-RAMATOU',        'OASIS',  'Oasis RAMATOU',              'Lomé',     'Ramatou',      6.141900, 1.207600, NULL, NULL, 'Tous les jours, 6 h - 22 h', false, false, true),
    ('BONICI-RAMATOU-OLD',   'BONICI', 'Bonici RAMATOU OLD',         'Lomé',     'Ramatou',      6.141300, 1.208400, NULL, 'Responsable Bonici Ramatou Old', 'Tous les jours, 10 h - 23 h', true, true, false),
    ('DABA-RAMATOU',         'DABA',   'Point de Vente DABA RAMATOU','Lomé',     'Ramatou',      6.142400, 1.206900, NULL, 'Responsable Daba Ramatou', 'Lun - sam, 8 h - 20 h', true, true, false),
    ('BONICI-RAMATOU',       'BONICI', 'Bonici RAMATOU',             'Lomé',     'Ramatou',      6.142800, 1.209100, NULL, 'Responsable Bonici Ramatou', 'Tous les jours, 10 h - 23 h', true, true, false),
    ('PDV-ZENER-SIEGE',      'PDV',    'Point de Vente ZENER - SIEGE','Lomé',    'ZENER-SIEGE',  6.137900, 1.212300, NULL, 'Accueil du siège', 'Lun - ven, 8 h - 17 h', false, false, true),
    ('OASIS-ANEHO-KPOTA',    'OASIS',  'Oasis ANEHO KPOTA',          'Aného',    'Kpota',        6.227800, 1.593400, NULL, NULL, 'Tous les jours, 6 h - 22 h', false, false, true),
    ('OASIS-TSEVIE',         'OASIS',  'Oasis TSEVIE',               'Tsévié',   NULL,           6.426100, 1.213300, NULL, NULL, 'Tous les jours, 6 h - 22 h', false, false, true),
    ('OASIS-KPALIME-KPETA',  'OASIS',  'Oasis KPALIME KPETA',        'Kpalimé',  'Kpeta',        6.900700, 0.630900, NULL, NULL, 'Tous les jours, 6 h - 22 h', false, false, true),
    ('OASIS-ATAKPAME',       'OASIS',  'Oasis ATAKPAME',             'Atakpamé', NULL,           7.533100, 1.126300, NULL, NULL, 'Tous les jours, 6 h - 22 h', false, false, true),
    ('OASIS-BLITTA',         'OASIS',  'Oasis BLITTA',               'Blitta',   NULL,           8.322600, 0.986100, NULL, NULL, 'Tous les jours, 6 h - 22 h', false, false, true),
    ('OASIS-KARA',           'OASIS',  'Oasis KARA',                 'Kara',     NULL,           9.551100, 1.186100, NULL, NULL, 'Tous les jours, 6 h - 22 h', false, false, true);

-- ---------------------------------------------------------------- catégories (Nos produits)
INSERT INTO category (code, name, subtitle, image, flow, place_kind, sort) VALUES
    ('CARBURANT',  'Carburant',             'Xtraline, Super, Xtrazole, Gasoil',         'cat_carburant.png',  'ACHAT', NULL,     1),
    ('LUBRIFIANTS','Lubrifiants',           'Lubrifiants pour vos moteurs',              'cat_lubrifiants.png','ACHAT', NULL,     2),
    ('GAZ',        'Gaz',                   'Sodigaz, Enora et Accessoires',             'cat_gaz.png',        'ACHAT', NULL,     3),
    ('SOLAIRE',    'Kits Solaires',         'Kits solaires pour vos maisons',            'cat_solaire.png',    'ACHAT', NULL,     4),
    ('DABA',       'Boutiques Daba',        'Poulets et Produits DABA',                  'cat_daba.png',       'REPAS', 'DABA',   5),
    ('BONICI',     'Restaurants Bonici',    'Restauration rapide Bonici',                'cat_bonici.png',     'REPAS', 'BONICI', 6),
    ('ZENCARD',    'Commander ZenCard',     'La ZenCard pour le libre-service',          NULL,                 'CARTE', NULL,     7),
    ('TELEPHONES', 'Téléphones & Tablettes','Téléphones portables et tablettes',         NULL,                 'ACHAT', NULL,     8);

-- sous-catégories (marques, menu Bonici)
INSERT INTO category (code, parent_id, name, subtitle, flow, place_kind, sort)
SELECT v.code, p.id, v.name, v.subtitle, p.flow, p.place_kind, v.sort
FROM (VALUES
    ('LUB-ELF',       'LUBRIFIANTS', 'ELF',           'Lubrifiants elf pour automobile',            1),
    ('LUB-TEXACO',    'LUBRIFIANTS', 'TEXACO',        'Lubrifiants texaco pour automobile',         2),
    ('GAZ-SODIGAZ',   'GAZ',         'Sodigaz',       'Bouteilles sodigaz et accessoires',          1),
    ('GAZ-ENORA',     'GAZ',         'Enora',         'Bouteilles enora et accessoires',            2),
    ('GAZ-ACCESSOIRES','GAZ',        'Accessoires',   'Accessoires : bruleurs, détendeurs, etc.',   3),
    ('BON-DEJEUNER',  'BONICI',      'Déjeuner',      'Déjeuner',                                   1),
    ('BON-BURGERS',   'BONICI',      'Burgers',       'Burgers',                                    2),
    ('BON-BOISSONS',  'BONICI',      'Boissons',      'Boissons',                                   3),
    ('BON-COIN-LOCAL','BONICI',      'Coin local',    'Repas traditionnels et locaux',              4),
    ('BON-PIZZAS',    'BONICI',      'Pizzas',        'Pizza de notre restauration bonici africa',  5),
    ('BON-SANDWICH',  'BONICI',      'Sandwich',      'Sandwich',                                   6),
    ('BON-CHAWARMA',  'BONICI',      'Chawarma',      'Chawarma',                                   7),
    ('BON-CHICKEN',   'BONICI',      'Fried Chicken', 'Fried chicken',                              8)
) AS v (code, parent, name, subtitle, sort)
JOIN category p ON p.code = v.parent;

-- ---------------------------------------------------------------- produits
INSERT INTO product (category_id, name, subtitle, description, price, unit, images, variable_price, sort)
SELECT c.id, v.name, v.subtitle, v.description, v.price, v.unit, v.images, v.variable, v.sort
FROM (VALUES
    ('CARBURANT', 'Xtraline', 'Carburant Xtraline', 'Le carburant Xtraline pour améliorer les performances du moteur tout en réduisant la consommation.', 822, 'Litre', ARRAY['fuel_xtraline.jpg', 'fuel_pompe.jpg'], false, 1),
    ('CARBURANT', 'Xtrazole', 'Carburant Xtrazole', 'Le carburant Xtrazole pour une combustion plus propre et une meilleure efficacité énergétique.', 771, 'Litre', ARRAY['fuel_xtrazole.jpg'], false, 2),
    ('CARBURANT', 'Super', 'Carburant Super', 'Le carburant Super : idéal pour les moteurs essence des petites voitures.', 817, 'Litre', ARRAY['fuel_super.jpg'], false, 3),
    ('CARBURANT', 'Gasoil', 'Carburant Gasoil', 'Le carburant Gasoil pour les moteurs diesel avec une combustion efficace.', 766, 'Litre', ARRAY['fuel_gasoil.jpg'], false, 4),
    ('DABA', 'Poulet (1 Kg)', 'Bon pour les rotis et à cuire en sauce', NULL, 2900, NULL, ARRAY['p_poulet.jpg'], false, 1),
    ('DABA', 'Blanc de poulet (1 Kg)', 'Bon pour un roti au beurre et aux fines herbes', NULL, 6500, NULL, ARRAY['p_blanc.jpg'], false, 2),
    ('DABA', 'Cuisses de poulet (1 Kg)', 'Bonnes pour la friture et barbecue', NULL, 2500, NULL, ARRAY['p_cuisses.jpg'], false, 3),
    ('DABA', 'Ailes de poulet (1 Kg)', 'Bonnes pour la friture', NULL, 2500, NULL, ARRAY['p_ailes.jpg'], false, 4),
    ('DABA', 'Gésiers (1 Kg)', 'Bons pour les brochettes', NULL, 2500, NULL, ARRAY['p_gesiers.jpg'], false, 5),
    ('DABA', 'Poulet Fumé (1 Kg)', 'Bon pour les sauces graines', NULL, 3800, NULL, ARRAY['p_fume.jpg'], false, 6),
    ('DABA', 'Blanc de poulet fumé (1 Kg)', 'Bon pour les lardons de poulet', NULL, 7500, NULL, '{}', false, 7),
    ('DABA', 'Saucisses non cuites (1 Kg)', 'Bonnes pour apéro et brunch', NULL, 1200, NULL, '{}', false, 8),
    ('DABA', 'Saucisses cuites (1 Kg)', 'Délicieuses pour un Hot Dog', NULL, 1250, NULL, '{}', false, 9),
    ('DABA', 'Merguez & Chipolata (1 Kg)', 'Super pour les BBQ et Grillades', NULL, 7000, NULL, '{}', false, 10),
    ('DABA', 'Saucissons (300g)', 'Super pour les sandwichs', NULL, 2500, NULL, '{}', false, 11),
    ('DABA', 'Paté de foie (200g)', 'Parfait pour une bonne tartine et petit déjeuner et le gouter des enfants', NULL, 1300, NULL, ARRAY['p_pate.jpg'], false, 12),
    ('DABA', 'Cuisses de poulet fumées (1 Kg)', 'Bonnes pour toutes sauces', NULL, 3500, NULL, '{}', false, 13),
    ('DABA', 'Saucissons (400g)', 'Super pour les sandwichs', NULL, 2500, NULL, '{}', false, 14),
    ('BON-PIZZAS', 'Autre', 'Autre Conso Bonici dont le prix est modifiable', 'Précisez votre consommation : le montant saisi est payé.', 0, NULL, '{}', true, 1),
    ('TELEPHONES', 'Blackview HERO 10', 'Design pliable, écran AMOLED', 'CPU MT6789 Octa-core 2.2GHz ; mémoire 36 (12+24) RAM + 256GB ROM ; caméra 32MP / 108MP ; batterie 4000mAh, 45W ; Android 14', 295000, NULL, '{}', false, 1),
    ('TELEPHONES', 'Blackview SHARK 9 5G', 'Octa-core UMS9620S', 'Mémoire 24 (8+16) RAM + 256GB ROM ; caméra 50MP / 8MP ; batterie 5000mAh, 18W ; Android 14', 120000, NULL, '{}', false, 2),
    ('TELEPHONES', 'Blackview SHARK 8', 'Octa-core 2.2GHz', 'Mémoire 16 (8+8) RAM + 256GB ROM ; caméra 13MP / 64MP ; batterie 5000mAh, 33W ; Android 14', 120000, NULL, '{}', false, 3),
    ('TELEPHONES', 'Blackview WAVE 8', 'Octa-core 1.6GHz', 'Mémoire 12 (4+8) RAM + 128GB ROM ; caméra 8MP / 13MP ; batterie 5000mAh ; Android 15', 75000, NULL, '{}', false, 4),
    ('TELEPHONES', 'Blackview Tablette 16 Pro', 'Tablette certifiée Widevine L1', 'Mémoire 24 (8+16) RAM + 256GB ROM ; écran 11 pouces FHD+ ; batterie 7700mAh ; Android 14', 130000, NULL, '{}', false, 5),
    ('TELEPHONES', 'Blackview MEGA 2', 'Tablette, mode PC', 'Mémoire 36 (12+24) RAM + 256GB ROM ; caméra 8MP / 16MP ; batterie 9000mAh ; Android 14', 175000, NULL, '{}', false, 6),
    ('TELEPHONES', 'DOOGEE Blade 10', 'Spreadtrum T606', 'Mémoire 9 (4+5) GB + 128GB ; écran 6.56 pouces 90Hz ; batterie 5150mAh ; NFC ; Android 14', 90000, NULL, '{}', false, 7),
    ('TELEPHONES', 'DOOGEE Blade ULTRA 10', 'Mémoire 12 (8+4) GB + 256GB', 'Caméra 50MP + 8MP ; écran 6.56 pouces 90Hz ; batterie 5150mAh ; double SIM + carte TF ; Android 14', 130000, NULL, '{}', false, 8),
    ('TELEPHONES', 'OUKITEL C57S', 'Mémoire 6 (2+4) GB + 64GB', 'Caméra 13MP ; batterie 4000mAh ; Android 14', 49000, NULL, '{}', false, 9),
    ('TELEPHONES', 'OUKITEL WP28S', 'Téléphone incassable', 'Capacité 16GB (4+12) + 128GB ; batterie 10600mAh ; caméra 13MP + 5MP ; écran 6.52 pouces ; GPS / NFC / OTG ; Android 14', 95000, NULL, '{}', false, 10),
    ('TELEPHONES', 'Blackview AirBuds 12', 'Écouteurs Bluetooth 5.4', 'Portée 10 m ; batterie 320mAh', 20000, NULL, '{}', false, 11),
    ('TELEPHONES', 'Blackview AirBuds 200', 'Écouteurs Bluetooth 5.3', 'Portée 10 m ; batterie 3.7V / 90mAh', 20000, NULL, '{}', false, 12),
    ('TELEPHONES', 'Blackview SmartWatch R50', 'Montre connectée', 'Appels, 24 modes sportifs, fréquence cardiaque, notifications ; batterie 350mAh', 25000, NULL, '{}', false, 13),
    ('TELEPHONES', 'Blackview SmartWatch X20', 'Montre connectée AMOLED', 'Appels, 100 modes sportifs, fréquence cardiaque, notifications ; batterie 380mAh', 25000, NULL, '{}', false, 14),
    ('TELEPHONES', 'Blackview SmartWatch WP30', 'Montre sport résistante à l''eau', '100 modes sportifs, fréquence cardiaque, 5 à 7 jours d''autonomie, charge magnétique', 25000, NULL, '{}', false, 15)
) AS v (category, name, subtitle, description, price, unit, images, variable, sort)
JOIN category c ON c.code = v.category;
