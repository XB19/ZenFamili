import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:qr_flutter/qr_flutter.dart';
import 'package:share_plus/share_plus.dart';

import '../models.dart';
import '../state/app_state.dart';
import '../theme.dart';
import '../utils/format.dart';
import '../widgets/common.dart';
import '../widgets/zen_card_view.dart';
import 'fuel_type_screen.dart';
import 'history_screens.dart';
import 'recharge_screen.dart';
import 'transfer_screen.dart';

class CardDetailsScreen extends StatelessWidget {
  const CardDetailsScreen(this.card, {super.key});

  final ZenCard card;

  void _push(BuildContext context, Widget screen) =>
      Navigator.of(context)
          .push(MaterialPageRoute<void>(builder: (_) => screen));

  void _showQr(BuildContext context) {
    showDialog<void>(
      context: context,
      builder: (context) => AlertDialog(
        backgroundColor: Colors.white,
        title: const Text('QR Code ZenCard', textAlign: TextAlign.center),
        content: SizedBox(
          width: 240,
          height: 240,
          child: QrImageView(data: card.number, size: 240),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: const Text('Fermer'),
          ),
        ],
      ),
    );
  }

  Future<void> _delete(BuildContext context) async {
    final confirmed = await confirmDialog(
      context,
      title: 'Supprimer la ZenCard',
      message: 'Cette carte sera retirée de votre compte ZenFamili.',
      action: 'Supprimer',
      destructive: true,
    );
    if (!confirmed || !context.mounted) return;
    context.read<AppState>().removeCard(card);
    Navigator.pop(context);
  }

  @override
  Widget build(BuildContext context) {
    context.watch<AppState>();
    return Scaffold(
      backgroundColor: ZenColors.lilacPage,
      appBar: AppBar(
        title: const Text('Détails de la carte'),
        actions: [
          IconButton(
            tooltip: 'Actualiser',
            onPressed: () => showMessage(context, 'Votre carte est à jour.'),
            icon: const CircleAvatar(
              radius: 15,
              backgroundColor: ZenColors.blue,
              child: Icon(Icons.refresh, color: Colors.white, size: 20),
            ),
          ),
          const SizedBox(width: 4),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(8, 4, 8, 24),
        children: [
          ZenCardView(
            card: card,
            showBalance: true,
            action: Material(
              color: Colors.white,
              borderRadius: BorderRadius.circular(8),
              child: InkWell(
                onTap: () => _showQr(context),
                child: const Padding(
                  padding: EdgeInsets.symmetric(horizontal: 30, vertical: 18),
                  child: Text(
                    'Afficher QR',
                    style: TextStyle(
                      fontSize: 20,
                      fontWeight: FontWeight.w700,
                      color: ZenColors.blue,
                    ),
                  ),
                ),
              ),
            ),
          ),
          const SizedBox(height: 22),
          _MenuTile(
            icon: Icons.account_balance_wallet_outlined,
            label: 'Recharger la ZenCard',
            onTap: () => _push(context, RechargeScreen(card: card)),
          ),
          _MenuTile(
            icon: Icons.send_to_mobile_outlined,
            label: 'Transférer crédit Zencard',
            onTap: () => _push(context, TransferScreen(card: card)),
          ),
          _MenuTile(
            icon: Icons.currency_exchange,
            label: 'Transactions de la ZenCard',
            onTap: () => _push(context, TransactionsScreen(card: card)),
          ),
          _MenuTile(
            icon: Icons.calendar_month_outlined,
            label: 'Récap mensuel des transactions',
            onTap: () => _push(context, MonthlyRecapScreen(card: card)),
          ),
          _MenuTile(
            icon: Icons.savings_outlined,
            label: 'Historique des recharges',
            onTap: () => _push(context, RechargesScreen(card: card)),
          ),
          _MenuTile(
            icon: Icons.stars_outlined,
            label: 'Historique de conversions de points',
            onTap: () => _push(context, const ConversionsScreen()),
          ),
          _MenuTile(
            icon: Icons.settings_outlined,
            label: 'Définir le type de carburant',
            onTap: () => _push(context, FuelTypeScreen(card: card)),
          ),
          _MenuTile(
            icon: Icons.share_outlined,
            label: 'Partager le numero de la ZenCard',
            onTap: () => SharePlus.instance.share(
              ShareParams(
                text: 'Mon numéro ZenCard : ${spacedCardNumber(card.number)}',
              ),
            ),
          ),
          _MenuTile(
            icon: Icons.delete_outline,
            label: 'Supprimer la ZenCard',
            danger: true,
            onTap: () => _delete(context),
          ),
        ],
      ),
    );
  }
}

class _MenuTile extends StatelessWidget {
  const _MenuTile({
    required this.icon,
    required this.label,
    required this.onTap,
    this.danger = false,
  });

  final IconData icon;
  final String label;
  final VoidCallback onTap;
  final bool danger;

  @override
  Widget build(BuildContext context) {
    final color = danger ? ZenColors.danger : ZenColors.blue;
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: Material(
        color: danger ? ZenColors.dangerTint : ZenColors.menuTile,
        borderRadius: BorderRadius.circular(8),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: onTap,
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 22),
            child: Row(
              children: [
                CircleAvatar(
                  radius: 21,
                  backgroundColor: Colors.white,
                  child: Icon(icon, color: color, size: 24),
                ),
                const SizedBox(width: 16),
                Expanded(
                  child: Text(
                    label,
                    style: TextStyle(
                      fontSize: 18,
                      fontWeight: FontWeight.w600,
                      color: color,
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
