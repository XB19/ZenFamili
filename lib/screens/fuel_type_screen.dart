import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../data/mock_data.dart';
import '../models.dart';
import '../state/app_state.dart';
import '../theme.dart';
import '../widgets/common.dart';

class FuelTypeScreen extends StatefulWidget {
  const FuelTypeScreen({super.key, required this.card});

  final ZenCard card;

  @override
  State<FuelTypeScreen> createState() => _FuelTypeScreenState();
}

class _FuelTypeScreenState extends State<FuelTypeScreen> {
  late String _selected = widget.card.fuelType;

  void _save() {
    context.read<AppState>().setFuelType(widget.card, _selected);
    Navigator.pop(context);
    showMessage(context, 'Type de carburant enregistré.');
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        centerTitle: false,
        titleSpacing: 0,
        title: const Text('Définir type de carburant'),
        actions: [
          TextButton(
            onPressed: _save,
            child: const Text(
              'Enrégister',
              style: TextStyle(fontSize: 17, fontWeight: FontWeight.w700),
            ),
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.all(12),
        children: [
          OutlinedPanel(
            padding: EdgeInsets.zero,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Container(
                  decoration: const BoxDecoration(
                    color: ZenColors.tint,
                    borderRadius: BorderRadius.vertical(
                      top: Radius.circular(15),
                    ),
                  ),
                  padding: const EdgeInsets.all(16),
                  child: const Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Choisir le type de carburant',
                        style: TextStyle(
                          fontSize: 18,
                          fontWeight: FontWeight.w700,
                          color: ZenColors.blue,
                        ),
                      ),
                      SizedBox(height: 6),
                      Text(
                        'Le type de carburant choisi ici sera le seul que votre '
                        'Zencard vous permettera de prendre sur une pompe dans '
                        'une Oasis Zener.\nCeci vous évitera de vous tromper de '
                        'type de carburant à la pompe',
                        style: TextStyle(
                          fontSize: 15,
                          fontWeight: FontWeight.w600,
                          color: ZenColors.blue,
                        ),
                      ),
                    ],
                  ),
                ),
                Padding(
                  padding: const EdgeInsets.fromLTRB(12, 14, 12, 14),
                  child: Column(
                    children: [
                      _FuelOption(
                        label: ZenCard.allFuels,
                        selected: _selected == ZenCard.allFuels,
                        onTap: () =>
                            setState(() => _selected = ZenCard.allFuels),
                      ),
                      for (final (name, logo) in MockData.fuels)
                        _FuelOption(
                          label: name,
                          logo: logo,
                          selected: _selected == name,
                          onTap: () => setState(() => _selected = name),
                        ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _FuelOption extends StatelessWidget {
  const _FuelOption({
    required this.label,
    required this.selected,
    required this.onTap,
    this.logo,
  });

  final String label;
  final String? logo;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final logo = this.logo;
    final foreground = selected ? Colors.white : ZenColors.ink;
    return Material(
      color: selected ? ZenColors.blue : Colors.transparent,
      borderRadius: BorderRadius.circular(12),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 16),
          child: Row(
            children: [
              if (logo != null) ...[
                ClipRRect(
                  borderRadius: BorderRadius.circular(6),
                  child: Image.asset(logo, width: 58, height: 38),
                ),
                const SizedBox(width: 12),
              ],
              Expanded(
                child: Text(
                  label,
                  style: TextStyle(
                    fontSize: 18,
                    fontWeight: FontWeight.w600,
                    color: foreground,
                  ),
                ),
              ),
              Icon(
                selected
                    ? Icons.radio_button_checked
                    : Icons.radio_button_unchecked,
                color: foreground,
              ),
            ],
          ),
        ),
      ),
    );
  }
}
