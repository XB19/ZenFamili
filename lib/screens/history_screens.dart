import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../models.dart';
import '../state/app_state.dart';
import '../theme.dart';
import '../utils/format.dart';
import '../widgets/common.dart';
import '../widgets/search_scaffold.dart';

bool _matches(Transaction tx, String query) =>
    tx.ref.toLowerCase().contains(query) ||
    tx.place.toLowerCase().contains(query) ||
    tx.title.toLowerCase().contains(query);

class TransactionsScreen extends StatelessWidget {
  const TransactionsScreen({super.key, required this.card});

  final ZenCard card;

  @override
  Widget build(BuildContext context) {
    context.watch<AppState>();
    return SearchScaffold(
      title: 'Transactions ZenCard',
      subtitle: 'N° ${card.number}',
      builder: (context, query) => _TransactionList(
        items: card.transactions.where((t) => _matches(t, query)).toList(),
        showNature: true,
        emptyText: 'Aucune transaction trouvée.',
      ),
    );
  }
}

class RechargesScreen extends StatelessWidget {
  const RechargesScreen({super.key, required this.card});

  final ZenCard card;

  @override
  Widget build(BuildContext context) {
    context.watch<AppState>();
    return SearchScaffold(
      title: 'Recharges ZenCard',
      subtitle: 'N° ${card.number}',
      backgroundColor: ZenColors.lilacPage,
      builder: (context, query) => _TransactionList(
        items: card.transactions
            .where((t) => t.isCredit && _matches(t, query))
            .toList(),
        showNature: false,
        emptyText: 'Aucune recharge trouvée.',
      ),
    );
  }
}

class _TransactionList extends StatelessWidget {
  const _TransactionList({
    required this.items,
    required this.showNature,
    required this.emptyText,
  });

  final List<Transaction> items;
  final bool showNature;
  final String emptyText;

  @override
  Widget build(BuildContext context) {
    if (items.isEmpty) return EmptyMessage(emptyText);
    return ListView.separated(
      padding: const EdgeInsets.fromLTRB(12, 12, 12, 24),
      itemCount: items.length,
      separatorBuilder: (_, _) => const SizedBox(height: 12),
      itemBuilder: (context, i) => _TransactionCard(items[i], showNature),
    );
  }
}

class _TransactionCard extends StatelessWidget {
  const _TransactionCard(this.tx, this.showNature);

  final Transaction tx;
  final bool showNature;

  @override
  Widget build(BuildContext context) {
    final color = tx.isCredit ? ZenColors.success : ZenColors.danger;
    final tint = tx.isCredit ? ZenColors.successTint : ZenColors.dangerTint;
    return Container(
      clipBehavior: Clip.antiAlias,
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: color),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Container(
            color: tint,
            padding: const EdgeInsets.fromLTRB(16, 18, 16, 18),
            child: Row(
              children: [
                Expanded(
                  child: Text(
                    tx.title,
                    style: TextStyle(
                      fontSize: 19,
                      fontWeight: FontWeight.w700,
                      color: color,
                    ),
                  ),
                ),
                Text(
                  '${tx.isCredit ? '' : '-'}${money(tx.amount)}',
                  style: TextStyle(
                    fontSize: 24,
                    fontWeight: FontWeight.w800,
                    letterSpacing: 1,
                    color: color,
                  ),
                ),
              ],
            ),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 16, 16, 0),
            child: Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      _Detail('N° Ref', tx.ref),
                      _Detail('Date', dateTimeLabel(tx.date)),
                      _Detail('Lieu', tx.place),
                    ],
                  ),
                ),
                CircleAvatar(
                  radius: 21,
                  backgroundColor: color,
                  child: Icon(
                    tx.isCredit ? Icons.south_west : Icons.north_east,
                    color: Colors.white,
                    size: 18,
                  ),
                ),
              ],
            ),
          ),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
            child: Divider(color: color, height: 1),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 0, 16, 14),
            child: Row(
              children: [
                CircleAvatar(
                  radius: showNature ? 19 : 14,
                  backgroundColor: ZenColors.slate,
                  child: Icon(
                    showNature ? Icons.info : Icons.money,
                    color: Colors.white,
                    size: showNature ? 22 : 15,
                  ),
                ),
                const SizedBox(width: 12),
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    if (showNature)
                      _Detail('Nature', tx.isCredit ? 'Crédit' : 'Débit'),
                    _Detail('Solde', '${money(tx.balanceAfter)} XOF'),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _Detail extends StatelessWidget {
  const _Detail(this.label, this.value);

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Text.rich(
      TextSpan(
        style: const TextStyle(
          fontSize: 15.5,
          fontWeight: FontWeight.w700,
          color: Color(0xFF3D3D3D),
        ),
        children: [
          TextSpan(
            text: '$label:  ',
            style: const TextStyle(color: Color(0xFF6E6E6E)),
          ),
          TextSpan(text: value),
        ],
      ),
    );
  }
}

class MonthlyRecapScreen extends StatelessWidget {
  const MonthlyRecapScreen({super.key, required this.card});

  final ZenCard card;

  @override
  Widget build(BuildContext context) {
    context.watch<AppState>();
    return SearchScaffold(
      title: 'Récap Mensuel',
      builder: (context, query) {
        final months = <String, ({int credit, int debit, int count})>{};
        for (final tx in card.transactions) {
          final month = monthLabel(tx.date);
          if (!month.toLowerCase().contains(query)) continue;
          final current = months[month] ?? (credit: 0, debit: 0, count: 0);
          months[month] = (
            credit: current.credit + (tx.isCredit ? tx.amount : 0),
            debit: current.debit + (tx.isCredit ? 0 : tx.amount),
            count: current.count + 1,
          );
        }
        if (months.isEmpty) {
          return const EmptyMessage('Aucune transaction trouvée.');
        }
        final entries = months.entries.toList();
        return ListView.separated(
          padding: const EdgeInsets.all(12),
          itemCount: entries.length,
          separatorBuilder: (_, _) => const SizedBox(height: 12),
          itemBuilder: (context, i) {
            final MapEntry(key: month, value: totals) = entries[i];
            return OutlinedPanel(
              padding: const EdgeInsets.all(18),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    month,
                    style: const TextStyle(
                      fontSize: 19,
                      fontWeight: FontWeight.w700,
                      color: ZenColors.blue,
                    ),
                  ),
                  const SizedBox(height: 8),
                  _Detail('Transactions', '${totals.count}'),
                  _Detail('Crédits', '${money(totals.credit)} XOF'),
                  _Detail('Débits', '${money(totals.debit)} XOF'),
                ],
              ),
            );
          },
        );
      },
    );
  }
}

class ConversionsScreen extends StatelessWidget {
  const ConversionsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Historique des conversions'),
        actions: [
          IconButton(
            tooltip: 'Actualiser',
            onPressed: () => showMessage(context, 'Historique à jour.'),
            icon: const Icon(Icons.refresh_rounded, size: 27),
          ),
          const SizedBox(width: 4),
        ],
      ),
      body: const Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(Icons.history, size: 84, color: Color(0xFFDDDDDD)),
            SizedBox(height: 14),
            Text(
              'Aucun historique disponible',
              style: TextStyle(
                fontSize: 19,
                fontWeight: FontWeight.w700,
                color: Color(0xFF777777),
              ),
            ),
            SizedBox(height: 10),
            Text(
              'Vous n\'avez pas encore converti de points',
              style: TextStyle(fontSize: 16, color: Color(0xFFA5A5A5)),
            ),
          ],
        ),
      ),
    );
  }
}
