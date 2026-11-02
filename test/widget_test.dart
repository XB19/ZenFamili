import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:provider/provider.dart';
import 'package:zenfamili/data/mock_data.dart';
import 'package:zenfamili/main.dart';
import 'package:zenfamili/models.dart';
import 'package:zenfamili/screens/recharge_screen.dart';
import 'package:zenfamili/state/app_state.dart';
import 'package:zenfamili/utils/format.dart';

void main() {
  setUpAll(() async {
    final font = FontLoader('Urbanist');
    for (final weight in [400, 500, 600, 700, 800]) {
      font.addFont(rootBundle.load('assets/fonts/Urbanist-$weight.ttf'));
    }
    await font.load();
  });

  group('format', () {
    test('money groupe les milliers', () {
      expect(money(685), '685');
      expect(money(25000), '25 000');
      expect(money(1000000), '1 000 000');
    });

    test('spacedCardNumber regroupe par 4', () {
      expect(
        spacedCardNumber('01000111000000001234'),
        '0100 0111 0000 0000 1234',
      );
    });
  });

  group('AppState', () {
    late AppState state;
    late ZenCard card;

    setUp(() {
      state = AppState();
      card = state.primaryCard!;
    });

    test('recharge crédite la carte et trace la transaction', () {
      state.recharge(card, 500);
      expect(card.balance, 2500);
      expect(card.transactions.first.isCredit, isTrue);
      expect(card.transactions.first.balanceAfter, 2500);
    });

    test('achat débite et crée une commande', () {
      final product = MockData.categories.first.products.first;
      final done = state.purchase(card: card, product: product, quantity: 2);
      expect(done, isTrue);
      expect(card.balance, 2000 - 1370);
      expect(state.orders.single.total, 1370);
    });

    test('achat refusé si solde insuffisant', () {
      final product = MockData.categories.first.products.first;
      final done = state.purchase(card: card, product: product, quantity: 3);
      expect(done, isFalse);
      expect(card.balance, 2000);
      expect(state.orders, isEmpty);
    });

    test('transfert refusé au-delà du solde', () {
      expect(state.transfer(card, 2001, '4541'), isFalse);
      expect(state.transfer(card, 2000, '4541'), isTrue);
      expect(card.balance, 0);
    });
  });

  testWidgets('la navigation par onglets affiche chaque écran', (tester) async {
    tester.view.physicalSize = const Size(1320, 2868);
    tester.view.devicePixelRatio = 3;
    addTearDown(tester.view.reset);

    await tester.pumpWidget(const ZenFamiliApp());
    expect(find.text('Portefeuille'), findsOneWidget);

    await tester.tap(find.text('Stations'));
    await tester.pumpAndSettle();
    expect(find.text('Oasis KARA'), findsOneWidget);

    await tester.tap(find.text('Cartes'));
    await tester.pumpAndSettle();
    expect(find.text('Ajouter une carte'), findsOneWidget);
    await tester.pumpWidget(const SizedBox());
  });

  testWidgets('recharge depuis un montant prédéfini', (tester) async {
    tester.view.physicalSize = const Size(1320, 2868);
    tester.view.devicePixelRatio = 3;
    addTearDown(tester.view.reset);

    late BuildContext context;
    await tester.pumpWidget(
      ZenFamiliApp(
        home: Builder(
          builder: (c) {
            context = c;
            return const SizedBox();
          },
        ),
      ),
    );
    final state = context.read<AppState>();
    Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) => RechargeScreen(card: state.primaryCard!),
      ),
    );
    await tester.pumpAndSettle();

    await tester.tap(find.text(money(5000)));
    await tester.pump();
    await tester.tap(find.text('Valider'));
    await tester.pumpAndSettle();

    expect(state.primaryCard!.balance, 7000);
    expect(find.text('Recharge effectuée'), findsOneWidget);
  });
}
