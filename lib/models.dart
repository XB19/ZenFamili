enum TxKind { deposit, purchase, transferOut }

class Transaction {
  const Transaction({
    required this.ref,
    required this.date,
    required this.place,
    required this.amount,
    required this.balanceAfter,
    required this.kind,
    this.label,
  });

  final String ref;
  final DateTime date;
  final String place;
  final int amount;
  final int balanceAfter;
  final TxKind kind;
  final String? label;

  bool get isCredit => kind == TxKind.deposit;

  String get title =>
      label ??
      switch (kind) {
        TxKind.deposit => 'Dépôt',
        TxKind.purchase => 'Achat',
        TxKind.transferOut => 'Transfert',
      };
}

class ZenCard {
  ZenCard({
    required this.number,
    required this.owner,
    required this.expiry,
    required this.balance,
    List<Transaction>? transactions,
  }) : transactions = transactions ?? [];

  final String number;
  final String owner;
  final String expiry;
  int balance;
  String fuelType = allFuels;
  final List<Transaction> transactions;

  static const allFuels = 'Tout type de carburant';
}

class PaymentMethod {
  const PaymentMethod(this.name, this.phone, this.logo);

  final String name;
  final String phone;
  final String logo;
}

class Product {
  const Product({
    required this.name,
    required this.subtitle,
    required this.description,
    required this.price,
    required this.images,
    this.unit,
  });

  final String name;
  final String subtitle;
  final String description;
  final int price;
  final List<String> images;

  /// Renseigné pour les produits vendus à l'unité de mesure (ex. `Litre`).
  final String? unit;
}

class Category {
  const Category({
    required this.title,
    required this.subtitle,
    required this.products,
    this.icon,
  });

  final String title;
  final String subtitle;
  final String? icon;
  final List<Product> products;
}

class Order {
  const Order({
    required this.ref,
    required this.product,
    required this.quantity,
    required this.total,
    required this.date,
    required this.cardNumber,
    this.beneficiary,
  });

  final String ref;
  final Product product;
  final int quantity;
  final int total;
  final DateTime date;
  final String cardNumber;
  final String? beneficiary;
}

class Station {
  const Station(this.name, this.city, this.distanceKm);

  final String name;
  final String city;
  final double distanceKm;
}

class Complaint {
  const Complaint({
    required this.subject,
    required this.description,
    required this.date,
    required this.attachments,
  });

  final String subject;
  final String description;
  final DateTime date;
  final List<String> attachments;
}
