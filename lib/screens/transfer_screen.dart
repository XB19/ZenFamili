import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';

import '../models.dart';
import '../state/app_state.dart';
import '../theme.dart';
import '../utils/format.dart';
import '../widgets/common.dart';
import '../widgets/zen_card_view.dart';

class TransferScreen extends StatefulWidget {
  const TransferScreen({super.key, required this.card});

  final ZenCard card;

  @override
  State<TransferScreen> createState() => _TransferScreenState();
}

class _TransferScreenState extends State<TransferScreen> {
  final _formKey = GlobalKey<FormState>();
  final _amount = TextEditingController();
  final _target = TextEditingController();
  final _comment = TextEditingController();

  @override
  void dispose() {
    _amount.dispose();
    _target.dispose();
    _comment.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    final amount = int.parse(_amount.text);
    final done = context.read<AppState>().transfer(
      widget.card,
      amount,
      _target.text,
    );
    if (!done) {
      showMessage(context, 'Solde insuffisant.');
      return;
    }
    await showSuccessSheet(
      context,
      title: 'Transfert effectué',
      message:
          '${money(amount)} XOF envoyés vers la carte ****${_target.text}.',
    );
    if (mounted) Navigator.pop(context);
  }

  @override
  Widget build(BuildContext context) {
    context.watch<AppState>();
    final card = widget.card;
    return Scaffold(
      backgroundColor: ZenColors.lilacPage,
      appBar: AppBar(title: const Text('Transfert Crédit ZenCard')),
      body: Form(
        key: _formKey,
        child: ListView(
          padding: const EdgeInsets.fromLTRB(12, 12, 12, 16),
          children: [
            OutlinedPanel(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'Zencard à débiter',
                    style: TextStyle(
                      fontSize: 19,
                      fontWeight: FontWeight.w700,
                      color: ZenColors.blue,
                    ),
                  ),
                  const SizedBox(height: 10),
                  Row(
                    children: [
                      const ZenCardThumbnail(width: 128),
                      const SizedBox(width: 16),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                const Icon(Icons.person, size: 18),
                                const SizedBox(width: 4),
                                Expanded(
                                  child: Text(
                                    card.owner,
                                    style: const TextStyle(
                                      fontSize: 16,
                                      fontWeight: FontWeight.w600,
                                    ),
                                  ),
                                ),
                              ],
                            ),
                            FittedBox(
                              child: Text(
                                'N: ${card.number}',
                                style: const TextStyle(
                                  fontSize: 14,
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                            ),
                            const SizedBox(height: 6),
                            Text(
                              '${money(card.balance)} Fcfa',
                              style: const TextStyle(
                                fontSize: 27,
                                fontWeight: FontWeight.w700,
                                color: ZenColors.blue,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
            const SizedBox(height: 26),
            ZenField(
              controller: _amount,
              hint: 'Montant à débiter',
              icon: Icons.payments_outlined,
              keyboardType: TextInputType.number,
              validator: (v) {
                final value = int.tryParse(v ?? '') ?? 0;
                return value > 0 ? null : 'Saisissez un montant valide';
              },
            ),
            const SizedBox(height: 28),
            const Text(
              'Numero de la carte',
              style: TextStyle(
                fontSize: 16,
                fontWeight: FontWeight.w600,
                color: ZenColors.blue,
              ),
            ),
            const SizedBox(height: 6),
            TextFormField(
              controller: _target,
              keyboardType: TextInputType.number,
              inputFormatters: [
                FilteringTextInputFormatter.digitsOnly,
                LengthLimitingTextInputFormatter(12),
              ],
              validator: (v) => (v ?? '').length >= 4
                  ? null
                  : 'Saisissez au moins 4 chiffres',
              style: const TextStyle(
                fontSize: 16,
                fontWeight: FontWeight.w600,
                color: ZenColors.blue,
              ),
              decoration: zenInputDecoration(
                hint: 'Saisir les derniers chiffres (4 à 12)',
                prefixIcon: const Icon(
                  Icons.credit_card,
                  color: ZenColors.blue,
                ),
                suffixIcon: IconButton(
                  tooltip: 'Effacer',
                  onPressed: _target.clear,
                  icon: const Icon(Icons.highlight_off, color: ZenColors.blue),
                ),
              ),
            ),
            const SizedBox(height: 8),
            ZenField(
              controller: _comment,
              hint: 'Commentaire',
              icon: Icons.abc,
              maxLines: 2,
            ),
          ],
        ),
      ),
      bottomNavigationBar: BottomAction(label: 'Valider', onPressed: _submit),
    );
  }
}
