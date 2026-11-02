import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../models.dart';
import '../state/app_state.dart';
import '../theme.dart';
import '../utils/format.dart';
import '../widgets/common.dart';
import '../widgets/search_scaffold.dart';
import 'notifications_screen.dart';

class OrdersScreen extends StatelessWidget {
  const OrdersScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final orders = context.watch<AppState>().orders;
    return Scaffold(
      appBar: BrandBar(
        subtitle: 'Commandes',
        onNotifications: () => openNotifications(context),
        onRefresh: () => showMessage(context, 'Commandes à jour.'),
      ),
      body: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(14, 16, 6, 0),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 12,
                    vertical: 8,
                  ),
                  decoration: const BoxDecoration(
                    color: ZenColors.blue,
                    borderRadius: BorderRadius.vertical(
                      top: Radius.circular(12),
                    ),
                  ),
                  child: const Text(
                    'Commandes',
                    style: TextStyle(
                      color: Colors.white,
                      fontSize: 16,
                      fontWeight: FontWeight.w500,
                    ),
                  ),
                ),
                TextButton.icon(
                  onPressed: () => openAllOrders(context),
                  iconAlignment: IconAlignment.end,
                  icon: const Icon(Icons.view_list_outlined),
                  label: const Text(
                    'Voir tout',
                    style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700),
                  ),
                ),
              ],
            ),
          ),
          Expanded(
            child: ListView.separated(
              padding: EdgeInsets.fromLTRB(
                12,
                12,
                12,
                MediaQuery.paddingOf(context).bottom + 16,
              ),
              itemCount: orders.length,
              separatorBuilder: (_, _) => const SizedBox(height: 10),
              itemBuilder: (context, i) => _OrderCard(orders[i]),
            ),
          ),
        ],
      ),
    );
  }
}

void openAllOrders(BuildContext context) {
  Navigator.of(context)
      .push(MaterialPageRoute<void>(builder: (_) => const AllOrdersScreen()));
}

class AllOrdersScreen extends StatelessWidget {
  const AllOrdersScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final orders = context.watch<AppState>().orders;
    return SearchScaffold(
      title: 'Mes commandes',
      builder: (context, query) {
        final items = orders
            .where(
              (o) =>
                  o.product.name.toLowerCase().contains(query) ||
                  o.ref.toLowerCase().contains(query),
            )
            .toList();
        if (items.isEmpty) {
          return const EmptyMessage('Aucune Transaction disponible.');
        }
        return ListView.separated(
          padding: const EdgeInsets.all(12),
          itemCount: items.length,
          separatorBuilder: (_, _) => const SizedBox(height: 10),
          itemBuilder: (context, i) => _OrderCard(items[i]),
        );
      },
    );
  }
}

class _OrderCard extends StatelessWidget {
  const _OrderCard(this.order);

  final Order order;

  @override
  Widget build(BuildContext context) {
    final beneficiary = order.beneficiary;
    return OutlinedPanel(
      child: Row(
        children: [
          Container(
            width: 54,
            height: 54,
            padding: const EdgeInsets.all(3),
            decoration: BoxDecoration(
              color: ZenColors.tint,
              borderRadius: BorderRadius.circular(8),
            ),
            child: Image.asset(order.product.images.first),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  order.product.name,
                  style: const TextStyle(
                    fontSize: 17,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                Text(
                  'Quantité: ${order.quantity} — ${order.ref}',
                  style: const TextStyle(
                    fontSize: 14,
                    fontWeight: FontWeight.w600,
                    color: ZenColors.blue,
                  ),
                ),
                Text(
                  dateTimeLabel(order.date),
                  style: const TextStyle(fontSize: 13),
                ),
                if (beneficiary != null)
                  Text(
                    'Cadeau pour $beneficiary',
                    style: const TextStyle(fontSize: 13),
                  ),
              ],
            ),
          ),
          Text(
            '${money(order.total)} FCFA',
            style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700),
          ),
        ],
      ),
    );
  }
}
