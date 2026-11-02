import '../models.dart';

/// Données de démonstration reprises des maquettes.
/// Ce fichier est le seul à remplacer lors du branchement au backend.
abstract final class MockData {
  static const userName = 'KOMADAN JOSUE';

  static ZenCard mainCard() => ZenCard(
    number: '01000111000000001234',
    owner: userName,
    expiry: '28/10/2031',
    balance: 2000,
    transactions: [
      Transaction(
        ref: 'ZH-648526',
        date: DateTime(2026, 10, 28, 12, 35),
        place: 'ZENER SIEGE',
        amount: 2000,
        balanceAfter: 2000,
        kind: TxKind.deposit,
      ),
    ],
  );

  static const paymentMethods = [
    PaymentMethod('Moov Money', '90 00 00 01', 'assets/images/pay_moov.jpg'),
    PaymentMethod('Mixx By Yas', '90 00 00 02', 'assets/images/pay_yas.jpg'),
  ];

  static const presetAmounts = [
    500,
    1000,
    2000,
    3000,
    5000,
    10000,
    15000,
    20000,
    25000,
  ];

  static const fuels = [
    ('Xtraline', 'assets/images/fuel_xtraline_s.jpg'),
    ('Xtrazole', 'assets/images/fuel_xtrazole.jpg'),
    ('Super', 'assets/images/fuel_super.jpg'),
    ('Gasoil', 'assets/images/fuel_gasoil.jpg'),
  ];

  // Seul le prix du Xtraline figure sur les maquettes : les trois autres sont
  // provisoires.
  static const _fuelProducts = [
    Product(
      name: 'Xtraline',
      subtitle: 'Carburant Xtraline',
      description:
          'Le carburant Xtraline pour améliorer les performances du moteur '
          'tout en réduisant la consommation.',
      price: 685,
      unit: 'Litre',
      images: [
        'assets/images/fuel_xtraline.jpg',
        'assets/images/fuel_pompe.jpg',
        'assets/images/fuel_xtraline.jpg',
      ],
    ),
    Product(
      name: 'Xtrazole',
      subtitle: 'Carburant Xtrazole',
      description: 'Le carburant Xtrazole, disponible dans les Oasis ZENER.',
      price: 685,
      unit: 'Litre',
      images: ['assets/images/fuel_xtrazole.jpg'],
    ),
    Product(
      name: 'Super',
      subtitle: 'Carburant Super',
      description: 'Le carburant Super, disponible dans les Oasis ZENER.',
      price: 685,
      unit: 'Litre',
      images: ['assets/images/fuel_super.jpg'],
    ),
    Product(
      name: 'Gasoil',
      subtitle: 'Carburant Gasoil',
      description: 'Le Gasoil, disponible dans les Oasis ZENER.',
      price: 685,
      unit: 'Litre',
      images: ['assets/images/fuel_gasoil.jpg'],
    ),
  ];

  static const _dabaProducts = [
    Product(
      name: 'Poulet (1 Kg)',
      subtitle: 'Bon pour les rotis et à cuire en sauce',
      description: 'Bon pour les rotis et à cuire en sauce',
      price: 2600,
      images: ['assets/images/p_poulet.jpg'],
    ),
    Product(
      name: 'Blanc de poulet (1 Kg)',
      subtitle: 'Bon pour un roti au beurre et aux fines herbes',
      description: 'Bon pour un roti au beurre et aux fines herbes',
      price: 6000,
      images: ['assets/images/p_blanc.jpg'],
    ),
    Product(
      name: 'Cuisses de poulet (1 Kg)',
      subtitle: 'Bonnes pour la friture et barbecue',
      description: 'Bonnes pour la friture et barbecue',
      price: 2200,
      images: ['assets/images/p_cuisses.jpg'],
    ),
    Product(
      name: 'Ailes de poulet (1 Kg)',
      subtitle: 'Bonnes pour la friture',
      description: 'Bonnes pour la friture',
      price: 2000,
      images: ['assets/images/p_ailes.jpg'],
    ),
    Product(
      name: 'Gésiers (1 Kg)',
      subtitle: 'Bons pour les brochettes',
      description: 'Bons pour les brochettes',
      price: 1900,
      images: ['assets/images/p_gesiers.jpg'],
    ),
    Product(
      name: 'Poulet Fumé (1 Kg)',
      subtitle: 'Bon pour les sauces graines',
      description: 'Bon pour les sauces graines',
      price: 3400,
      images: ['assets/images/p_fume.jpg'],
    ),
    Product(
      name: 'Paté de foie (200g)',
      subtitle: 'Parfait pour une bonne tartine',
      description:
          'Parfait pour une bonne tartine et petit déjeuner et le gouter des '
          'enfants',
      price: 1000,
      images: [
        'assets/images/p_pate.jpg',
        'assets/images/p_pate.jpg',
        'assets/images/p_pate.jpg',
      ],
    ),
  ];

  static const categories = [
    Category(
      title: 'Carburant',
      subtitle: 'Xtraline, Super, Xtrazole, Gasoil',
      icon: 'assets/images/cat_carburant.png',
      products: _fuelProducts,
    ),
    Category(
      title: 'Lubrifiants',
      subtitle: 'Lubrifiants pour vos moteurs',
      icon: 'assets/images/cat_lubrifiants.png',
      products: [],
    ),
    Category(
      title: 'Gaz',
      subtitle: 'Sodigaz, Enora et Accessoires',
      icon: 'assets/images/cat_gaz.png',
      products: [],
    ),
    Category(
      title: 'Kits Solaires',
      subtitle: 'Kits solaires pour vos maisons',
      icon: 'assets/images/cat_solaire.png',
      products: [],
    ),
    Category(
      title: 'Boutiques Daba',
      subtitle: 'Poulets et Produits DABA',
      icon: 'assets/images/cat_daba.png',
      products: _dabaProducts,
    ),
    Category(
      title: 'Restaurants Bonici',
      subtitle: 'Restauration rapide Bonici',
      icon: 'assets/images/cat_bonici.png',
      products: [],
    ),
    Category(
      title: 'Commander ZenCard',
      subtitle: 'Votre carte ZENER',
      products: [],
    ),
    Category(
      title: 'Téléphones & Tablettes',
      subtitle: 'Smartphones et tablettes',
      products: [],
    ),
  ];

  static const oasis = [
    Station('LYCEE FRANCAIS', 'Lomé, Adjololo', 13.65),
    Station('AGOE 2 LIONS', 'Lomé, Agoe 2 Lions', 4.67),
    Station('ANEHO KPOTA', 'Aneho, Kpota', 48.14),
    Station('KPALIME KPETA', 'Kpalime, Kpeta', 92.54),
    Station('RAMATOU', 'Lomé, Ramatou', 18.26),
    Station('TSEVIE', 'Tsevie', 25.93),
    Station('KARA', 'Kara', 369.70),
    Station('TELESSOU', 'Lomé, Telessou', 2.75),
    Station('TAM-TAM', 'Lomé, Adewi', 11.09),
    Station('BLITTA', 'Blitta', 706.26),
    Station('ATAKPAME', 'Atakpamé', 137.35),
  ];

  static const complaintSubjects = [
    'Recharge ZenCard',
    'Transaction',
    'Commande',
    'Station',
    'Application',
    'Autre',
  ];
}
