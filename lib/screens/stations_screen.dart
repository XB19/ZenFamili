import 'package:flutter/material.dart';

import '../data/mock_data.dart';
import '../models.dart';
import '../theme.dart';
import '../widgets/common.dart';
import 'notifications_screen.dart';

class StationsScreen extends StatefulWidget {
  const StationsScreen({super.key});

  @override
  State<StationsScreen> createState() => _StationsScreenState();
}

class _StationsScreenState extends State<StationsScreen> {
  static const _tabs = ['Oasis', 'Bonici', 'Daba', 'Point de Vente'];
  int _tab = 0;

  @override
  Widget build(BuildContext context) {
    final stations = _tab == 0 ? MockData.oasis : const <Station>[];
    return Scaffold(
      appBar: BrandBar(
        subtitle: 'Stations',
        onNotifications: () => openNotifications(context),
        onRefresh: () => showMessage(context, 'Stations à jour.'),
      ),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(10, 14, 6, 4),
            child: Row(
              children: [
                Expanded(
                  child: SingleChildScrollView(
                    scrollDirection: Axis.horizontal,
                    child: Row(
                      children: [
                        for (var i = 0; i < _tabs.length; i++)
                          _StationTab(
                            label: _tabs[i],
                            selected: i == _tab,
                            onTap: () => setState(() => _tab = i),
                          ),
                      ],
                    ),
                  ),
                ),
                TextButton.icon(
                  onPressed: () => showMessage(
                    context,
                    'La carte des stations arrive bientôt.',
                  ),
                  iconAlignment: IconAlignment.end,
                  icon: const Icon(Icons.map_outlined),
                  label: const Text(
                    'Carte',
                    style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700),
                  ),
                ),
              ],
            ),
          ),
          Expanded(
            child: stations.isEmpty
                ? const EmptyMessage('Aucun établissement disponible.')
                : ListView.builder(
                    padding: EdgeInsets.fromLTRB(
                      0,
                      6,
                      0,
                      MediaQuery.paddingOf(context).bottom + 16,
                    ),
                    itemCount: stations.length,
                    itemBuilder: (context, i) => _StationRow(stations[i]),
                  ),
          ),
        ],
      ),
    );
  }
}

class _StationTab extends StatelessWidget {
  const _StationTab({
    required this.label,
    required this.selected,
    required this.onTap,
  });

  final String label;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
        decoration: BoxDecoration(
          color: selected ? ZenColors.blue : Colors.transparent,
          borderRadius: const BorderRadius.vertical(top: Radius.circular(12)),
        ),
        child: Text(
          label,
          style: TextStyle(
            fontSize: 16,
            fontWeight: FontWeight.w500,
            color: selected ? Colors.white : ZenColors.ink,
          ),
        ),
      ),
    );
  }
}

class _StationRow extends StatelessWidget {
  const _StationRow(this.station);

  final Station station;

  void _showDetails(BuildContext context) {
    showModalBottomSheet<void>(
      context: context,
      backgroundColor: Colors.white,
      builder: (context) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(20),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'Oasis ${station.name}',
                style: const TextStyle(
                  fontSize: 21,
                  fontWeight: FontWeight.w700,
                  color: ZenColors.blue,
                ),
              ),
              const SizedBox(height: 8),
              Text(station.city, style: const TextStyle(fontSize: 16)),
              const SizedBox(height: 4),
              Text(
                'À ${station.distanceKm.toStringAsFixed(2)} Km de vous',
                style: const TextStyle(fontSize: 16),
              ),
            ],
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: () => _showDetails(context),
      child: Padding(
        padding: const EdgeInsets.fromLTRB(16, 9, 14, 9),
        child: Row(
          children: [
            const Icon(
              Icons.pin_drop_outlined,
              color: ZenColors.blue,
              size: 28,
            ),
            const SizedBox(width: 14),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  ShaderMask(
                    blendMode: BlendMode.srcIn,
                    shaderCallback: (bounds) => const LinearGradient(
                      colors: [ZenColors.blue, ZenColors.blue, ZenColors.green],
                      stops: [0, .35, 1],
                    ).createShader(bounds),
                    child: Text(
                      'Oasis ${station.name}',
                      style: const TextStyle(
                        fontSize: 17,
                        fontWeight: FontWeight.w700,
                        color: Colors.white,
                      ),
                    ),
                  ),
                  Text(
                    station.city,
                    style: const TextStyle(
                      fontSize: 15,
                      fontWeight: FontWeight.w500,
                      color: ZenColors.ink,
                    ),
                  ),
                ],
              ),
            ),
            Text(
              '${station.distanceKm.toStringAsFixed(2)} Km',
              style: const TextStyle(
                fontSize: 15.5,
                fontWeight: FontWeight.w600,
              ),
            ),
            const Icon(Icons.chevron_right, size: 26),
          ],
        ),
      ),
    );
  }
}
