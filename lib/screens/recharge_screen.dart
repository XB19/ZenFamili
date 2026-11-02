import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';

import '../data/mock_data.dart';
import '../models.dart';
import '../state/app_state.dart';
import '../theme.dart';
import '../utils/format.dart';
import '../widgets/common.dart';
import '../widgets/zen_card_view.dart';

class RechargeScreen extends StatefulWidget {
  const RechargeScreen({super.key, required this.card});

  final ZenCard card;

  @override
  State<RechargeScreen> createState() => _RechargeScreenState();
}

class _RechargeScreenState extends State<RechargeScreen> {
  final _amount = TextEditingController();

  int get _value => int.tryParse(_amount.text) ?? 0;

  @override
  void dispose() {
    _amount.dispose();
    super.dispose();
  }

  void _setAmount(int value) {
    setState(() => _amount.text = '$value');
  }

  Future<void> _choosePayment() async {
    final state = context.read<AppState>();
    final picked = await showModalBottomSheet<PaymentMethod>(
      context: context,
      backgroundColor: Colors.white,
      builder: (context) => SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Padding(
              padding: EdgeInsets.all(16),
              child: Text(
                'Moyen de paiement',
                style: TextStyle(fontSize: 19, fontWeight: FontWeight.w700),
              ),
            ),
            for (final method in MockData.paymentMethods)
              ListTile(
                leading: ClipRRect(
                  borderRadius: BorderRadius.circular(8),
                  child: Image.asset(method.logo, width: 44, height: 44),
                ),
                title: Text(method.name),
                subtitle: Text(method.phone),
                trailing: method == state.paymentMethod
                    ? const Icon(Icons.check_circle, color: ZenColors.blue)
                    : null,
                onTap: () => Navigator.pop(context, method),
              ),
          ],
        ),
      ),
    );
    if (picked != null) state.setPaymentMethod(picked);
  }

  Future<void> _submit() async {
    final amount = _value;
    if (amount <= 0) {
      showMessage(context, 'Saisissez un montant.');
      return;
    }
    context.read<AppState>().recharge(widget.card, amount);
    await showSuccessSheet(
      context,
      title: 'Recharge effectuée',
      message: '${money(amount)} XOF ajoutés à votre ZenCard.',
    );
    if (mounted) Navigator.pop(context);
  }

  @override
  Widget build(BuildContext context) {
    final state = context.watch<AppState>();
    final card = widget.card;
    final method = state.paymentMethod;
    return Scaffold(
      appBar: AppBar(title: const Text('Recharger Zencard')),
      body: ListView(
        children: [
          Container(
            color: ZenColors.tint,
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 20),
            child: Row(
              children: [
                const ZenCardThumbnail(width: 108),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      FittedBox(
                        child: Text(
                          'No : ${spacedCardNumber(card.number)}',
                          style: const TextStyle(
                            fontSize: 15,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ),
                      Text(
                        '${money(card.balance)} XOF',
                        style: const TextStyle(
                          fontSize: 28,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                      FittedBox(
                        child: Text(
                          'Propriétaire : ${card.owner}',
                          style: const TextStyle(
                            fontSize: 13,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(14, 20, 14, 16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const SectionTitle('Moyen de paiement'),
                const SizedBox(height: 12),
                Row(
                  children: [
                    ClipRRect(
                      borderRadius: BorderRadius.circular(12),
                      child: Image.asset(method.logo, width: 66, height: 66),
                    ),
                    const SizedBox(width: 14),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            method.name,
                            style: const TextStyle(
                              fontSize: 18,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                          Text(
                            method.phone,
                            style: const TextStyle(
                              fontSize: 15,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ],
                      ),
                    ),
                    PillButton(
                      label: 'Modifier',
                      color: ZenColors.grey,
                      onPressed: _choosePayment,
                    ),
                  ],
                ),
                const SizedBox(height: 24),
                const SectionTitle('Entrer le montant'),
                const SizedBox(height: 10),
                TextField(
                  controller: _amount,
                  keyboardType: TextInputType.number,
                  inputFormatters: [FilteringTextInputFormatter.digitsOnly],
                  onChanged: (_) => setState(() {}),
                  style: const TextStyle(
                    fontSize: 17,
                    fontWeight: FontWeight.w700,
                    color: ZenColors.blue,
                  ),
                  decoration: zenInputDecoration(
                    hint: 'Montant',
                    prefixIcon: const Icon(
                      Icons.pin_outlined,
                      color: ZenColors.blue,
                    ),
                    suffixIcon: IconButton(
                      tooltip: 'Effacer',
                      onPressed: () => setState(_amount.clear),
                      icon: const Icon(
                        Icons.highlight_off,
                        color: ZenColors.blue,
                      ),
                    ),
                  ),
                ),
                const SizedBox(height: 18),
                const Row(
                  children: [
                    Expanded(child: Divider(indent: 20, endIndent: 8)),
                    Text(
                      'OU',
                      style: TextStyle(
                        fontSize: 16,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                    Expanded(child: Divider(indent: 8, endIndent: 20)),
                  ],
                ),
                const SizedBox(height: 18),
                const SectionTitle('Selectionner un montant'),
                const SizedBox(height: 12),
                GridView.count(
                  crossAxisCount: 3,
                  shrinkWrap: true,
                  physics: const NeverScrollableScrollPhysics(),
                  crossAxisSpacing: 16,
                  mainAxisSpacing: 12,
                  childAspectRatio: 2.85,
                  children: [
                    for (final amount in MockData.presetAmounts)
                      _AmountChip(
                        amount: amount,
                        selected: amount == _value,
                        onTap: () => _setAmount(amount),
                      ),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
      bottomNavigationBar: BottomAction(label: 'Valider', onPressed: _submit),
    );
  }
}

class _AmountChip extends StatelessWidget {
  const _AmountChip({
    required this.amount,
    required this.selected,
    required this.onTap,
  });

  final int amount;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: selected ? ZenColors.blue : Colors.white,
      shape: StadiumBorder(
        side: BorderSide(color: selected ? ZenColors.blue : ZenColors.grey),
      ),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: Center(
          child: Text(
            money(amount),
            style: TextStyle(
              fontSize: 16,
              fontWeight: FontWeight.w700,
              color: selected ? Colors.white : ZenColors.ink,
            ),
          ),
        ),
      ),
    );
  }
}
