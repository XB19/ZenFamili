import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../state/app_state.dart';
import '../widgets/zen_bottom_nav.dart';
import 'cards_screen.dart';
import 'home_screen.dart';
import 'more_screen.dart';
import 'orders_screen.dart';
import 'stations_screen.dart';

class Shell extends StatelessWidget {
  const Shell({super.key});

  static const _items = [
    ZenNavItem('Cartes', Icons.credit_card_outlined),
    ZenNavItem('Stations', Icons.local_gas_station_outlined),
    ZenNavItem('Accueil', Icons.home_outlined),
    ZenNavItem('Cmdes', Icons.shopping_cart_outlined),
    ZenNavItem('Autres', Icons.more_horiz),
  ];

  @override
  Widget build(BuildContext context) {
    final state = context.watch<AppState>();
    return Scaffold(
      extendBody: true,
      body: IndexedStack(
        index: state.tab,
        children: const [
          CardsScreen(),
          StationsScreen(),
          HomeScreen(),
          OrdersScreen(),
          MoreScreen(),
        ],
      ),
      bottomNavigationBar: ZenBottomNav(
        items: _items,
        index: state.tab,
        onSelected: state.setTab,
      ),
    );
  }
}
