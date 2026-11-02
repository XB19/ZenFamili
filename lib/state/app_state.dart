import 'dart:math';

import 'package:flutter/foundation.dart';

import '../data/mock_data.dart';
import '../models.dart';

/// État en mémoire de l'application. Les actions simulent le serveur :
/// tout repart des données de démonstration au redémarrage.
class AppState extends ChangeNotifier {
  AppState() : cards = [MockData.mainCard()];

  final List<ZenCard> cards;
  final List<Order> orders = [];
  final List<Complaint> complaints = [];
  PaymentMethod paymentMethod = MockData.paymentMethods.first;
  bool pinLock = false;
  bool fingerprintLock = false;
  int tab = homeTab;
  final Random _random = Random();

  static const cardsTab = 0;
  static const stationsTab = 1;
  static const homeTab = 2;
  static const ordersTab = 3;

  void setTab(int index) {
    tab = index;
    notifyListeners();
  }

  String get userName => MockData.userName;
  ZenCard? get primaryCard => cards.isEmpty ? null : cards.first;

  String _newRef() => 'ZH-${100000 + _random.nextInt(900000)}';

  void setPaymentMethod(PaymentMethod method) {
    paymentMethod = method;
    notifyListeners();
  }

  void recharge(ZenCard card, int amount) {
    card.balance += amount;
    card.transactions.insert(
      0,
      Transaction(
        ref: _newRef(),
        date: DateTime.now(),
        place: paymentMethod.name.toUpperCase(),
        amount: amount,
        balanceAfter: card.balance,
        kind: TxKind.deposit,
      ),
    );
    notifyListeners();
  }

  /// Retourne `false` si le solde est insuffisant.
  bool transfer(ZenCard card, int amount, String target) {
    if (amount > card.balance) return false;
    card.balance -= amount;
    card.transactions.insert(
      0,
      Transaction(
        ref: _newRef(),
        date: DateTime.now(),
        place: 'CARTE ****$target',
        amount: amount,
        balanceAfter: card.balance,
        kind: TxKind.transferOut,
      ),
    );
    notifyListeners();
    return true;
  }

  /// Retourne `false` si le solde est insuffisant.
  bool purchase({
    required ZenCard card,
    required Product product,
    required int quantity,
    String? beneficiary,
  }) {
    final total = product.price * quantity;
    if (total > card.balance) return false;
    final ref = _newRef();
    final now = DateTime.now();
    card.balance -= total;
    card.transactions.insert(
      0,
      Transaction(
        ref: ref,
        date: now,
        place: 'ZENFAMILI',
        amount: total,
        balanceAfter: card.balance,
        kind: TxKind.purchase,
        label: product.name,
      ),
    );
    orders.insert(
      0,
      Order(
        ref: ref,
        product: product,
        quantity: quantity,
        total: total,
        date: now,
        cardNumber: card.number,
        beneficiary: beneficiary,
      ),
    );
    notifyListeners();
    return true;
  }

  void addCard(String number) {
    cards.add(
      ZenCard(
        number: number,
        owner: userName,
        expiry: '28/10/2031',
        balance: 0,
      ),
    );
    notifyListeners();
  }

  void removeCard(ZenCard card) {
    cards.remove(card);
    notifyListeners();
  }

  void setFuelType(ZenCard card, String fuel) {
    card.fuelType = fuel;
    notifyListeners();
  }

  void addComplaint(Complaint complaint) {
    complaints.insert(0, complaint);
    notifyListeners();
  }

  void setPinLock(bool value) {
    pinLock = value;
    notifyListeners();
  }

  void setFingerprintLock(bool value) {
    fingerprintLock = value;
    notifyListeners();
  }
}
