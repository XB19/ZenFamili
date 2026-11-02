import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';

import '../models.dart';
import '../state/app_state.dart';
import '../theme.dart';
import '../widgets/common.dart';
import '../widgets/zen_card_view.dart';
import 'card_details_screen.dart';
import 'notifications_screen.dart';

class CardsScreen extends StatelessWidget {
  const CardsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final cards = context.watch<AppState>().cards;
    return Scaffold(
      appBar: BrandBar(
        subtitle: 'Mes Cartes',
        onNotifications: () => openNotifications(context),
        onRefresh: () => showMessage(context, 'Vos cartes sont à jour.'),
      ),
      // Ce Scaffold est imbriqué dans Shell : il ignore la barre de navigation.
      floatingActionButton: Padding(
        padding: EdgeInsets.only(bottom: MediaQuery.paddingOf(context).bottom),
        child: ZenFab(
          icon: Icons.add_card,
          label: 'Ajouter une carte',
          onPressed: () => _addCard(context),
        ),
      ),
      body: cards.isEmpty
          ? const EmptyMessage('Aucune carte enregistrée.')
          : ListView.separated(
              padding: EdgeInsets.fromLTRB(
                12,
                8,
                12,
                MediaQuery.paddingOf(context).bottom + 90,
              ),
              itemCount: cards.length,
              separatorBuilder: (_, _) => const SizedBox(height: 16),
              itemBuilder: (context, i) => _CardEntry(cards[i]),
            ),
    );
  }

  void _addCard(BuildContext context) {
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.white,
      builder: (_) => const _AddCardSheet(),
    );
  }
}

class _CardEntry extends StatelessWidget {
  const _CardEntry(this.card);

  final ZenCard card;

  void _open(BuildContext context) => Navigator.of(context)
      .push(MaterialPageRoute<void>(builder: (_) => CardDetailsScreen(card)));

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: () => _open(context),
      child: ZenCardView(
        card: card,
        action: Material(
          color: Colors.white,
          borderRadius: BorderRadius.circular(8),
          child: InkWell(
            onTap: () => _open(context),
            child: const Padding(
              padding: EdgeInsets.symmetric(horizontal: 22, vertical: 12),
              child: Row(
                children: [
                  Text(
                    'Ouvrir',
                    style: TextStyle(
                      fontSize: 19,
                      fontWeight: FontWeight.w700,
                      color: ZenColors.blue,
                    ),
                  ),
                  SizedBox(width: 6),
                  Icon(Icons.arrow_right_alt, color: ZenColors.blue, size: 24),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _AddCardSheet extends StatefulWidget {
  const _AddCardSheet();

  @override
  State<_AddCardSheet> createState() => _AddCardSheetState();
}

class _AddCardSheetState extends State<_AddCardSheet> {
  static const _numberLength = 20;
  final _formKey = GlobalKey<FormState>();
  final _number = TextEditingController();

  @override
  void dispose() {
    _number.dispose();
    super.dispose();
  }

  void _submit() {
    if (!_formKey.currentState!.validate()) return;
    context.read<AppState>().addCard(_number.text);
    Navigator.pop(context);
    showMessage(context, 'ZenCard ajoutée.');
  }

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: EdgeInsets.fromLTRB(
        16,
        24,
        16,
        MediaQuery.viewInsetsOf(context).bottom + 16,
      ),
      child: SafeArea(
        child: Form(
          key: _formKey,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text(
                'Ajouter une carte',
                style: TextStyle(fontSize: 21, fontWeight: FontWeight.w700),
              ),
              const SizedBox(height: 16),
              TextFormField(
                controller: _number,
                keyboardType: TextInputType.number,
                inputFormatters: [
                  FilteringTextInputFormatter.digitsOnly,
                  LengthLimitingTextInputFormatter(_numberLength),
                ],
                validator: (v) => (v ?? '').length == _numberLength
                    ? null
                    : 'Le numéro comporte $_numberLength chiffres',
                decoration: zenInputDecoration(
                  hint: 'Numéro de la carte',
                  prefixIcon: const Icon(
                    Icons.credit_card,
                    color: ZenColors.blue,
                  ),
                ),
              ),
              const SizedBox(height: 16),
              PrimaryButton(label: 'Ajouter', onPressed: _submit),
            ],
          ),
        ),
      ),
    );
  }
}
