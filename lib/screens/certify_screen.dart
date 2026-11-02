import 'package:file_picker/file_picker.dart';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../state/app_state.dart';
import '../theme.dart';
import '../widgets/common.dart';

class CertifyScreen extends StatefulWidget {
  const CertifyScreen({super.key});

  @override
  State<CertifyScreen> createState() => _CertifyScreenState();
}

class _CertifyScreenState extends State<CertifyScreen> {
  static const _titles = [
    'Numéro de carte',
    'Photo du propriétaire',
    'Photo verso de la ZenCard',
  ];

  int _step = 0;
  final List<String?> _photos = [null, null];

  Future<void> _pickPhoto(int index) async {
    final files = await FilePicker.pickFiles(type: FileType.image);
    if (files.isEmpty || !mounted) return;
    setState(() => _photos[index] = files.first.name);
  }

  Future<void> _next() async {
    if (_step < _titles.length - 1) {
      setState(() => _step++);
      return;
    }
    await showSuccessSheet(
      context,
      title: 'Demande envoyée',
      message: 'Votre demande de certification est en cours de vérification.',
    );
    if (mounted) Navigator.pop(context);
  }

  Widget _stepBody(String? cardNumber) {
    if (_step == 0) {
      return Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text(
            'ZenCard principale du compte',
            style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700),
          ),
          const SizedBox(height: 14),
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(24),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(12),
            ),
            child: FittedBox(
              alignment: Alignment.centerLeft,
              fit: BoxFit.scaleDown,
              child: Text(
                'N. ${cardNumber ?? '-'}',
                style: const TextStyle(
                  fontSize: 17,
                  fontWeight: FontWeight.w700,
                  color: ZenColors.blue,
                ),
              ),
            ),
          ),
        ],
      );
    }
    final photo = _photos[_step - 1];
    return OutlinedButton.icon(
      onPressed: () => _pickPhoto(_step - 1),
      icon: Icon(
        photo == null ? Icons.add_a_photo_outlined : Icons.check_circle,
      ),
      label: Text(
        photo ?? 'Choisir une photo',
        overflow: TextOverflow.ellipsis,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final card = context.watch<AppState>().primaryCard;
    final canContinue =
        card != null && (_step == 0 || _photos[_step - 1] != null);
    return Scaffold(
      backgroundColor: ZenColors.lilacPage,
      appBar: AppBar(title: const Text('Certifier mon compte')),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(22, 24, 22, 24),
        children: [
          for (var i = 0; i < _titles.length; i++)
            _StepRow(
              number: i + 1,
              title: _titles[i],
              active: i == _step,
              reached: i <= _step,
              last: i == _titles.length - 1,
              body: i != _step
                  ? null
                  : Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        _stepBody(card?.number),
                        const SizedBox(height: 18),
                        FilledButton(
                          onPressed: canContinue ? _next : null,
                          style: FilledButton.styleFrom(
                            backgroundColor: ZenColors.blue,
                            padding: const EdgeInsets.symmetric(
                              horizontal: 34,
                              vertical: 18,
                            ),
                          ),
                          child: Text(
                            _step == _titles.length - 1 ? 'Envoyer' : 'Suivant',
                            style: const TextStyle(fontSize: 16),
                          ),
                        ),
                        const SizedBox(height: 30),
                      ],
                    ),
            ),
        ],
      ),
    );
  }
}

class _StepRow extends StatelessWidget {
  const _StepRow({
    required this.number,
    required this.title,
    required this.active,
    required this.reached,
    required this.last,
    this.body,
  });

  final int number;
  final String title;
  final bool active;
  final bool reached;
  final bool last;
  final Widget? body;

  @override
  Widget build(BuildContext context) {
    final color = reached ? ZenColors.blue : const Color(0xFFADABB0);
    final body = this.body;
    return IntrinsicHeight(
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          SizedBox(
            width: 36,
            child: Column(
              children: [
                CircleAvatar(
                  radius: 17,
                  backgroundColor: color,
                  child: Text(
                    '$number',
                    style: const TextStyle(color: Colors.white, fontSize: 14),
                  ),
                ),
                if (!last)
                  Expanded(
                    child: Container(
                      width: 1.5,
                      constraints: const BoxConstraints(minHeight: 34),
                      margin: const EdgeInsets.symmetric(vertical: 4),
                      color: active ? ZenColors.blue : const Color(0xFFC8C8C8),
                    ),
                  ),
              ],
            ),
          ),
          const SizedBox(width: 16),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                SizedBox(
                  height: 34,
                  child: Align(
                    alignment: Alignment.centerLeft,
                    child: Text(
                      title,
                      style: const TextStyle(
                        fontSize: 19,
                        fontWeight: FontWeight.w500,
                      ),
                    ),
                  ),
                ),
                if (body != null) ...[const SizedBox(height: 14), body],
              ],
            ),
          ),
        ],
      ),
    );
  }
}
