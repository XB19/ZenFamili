import 'package:flutter/material.dart';

import '../theme.dart';

/// Affiche un texte balisé : `# ` grand titre, `## ` titre, `- ` puce,
/// `**gras**` en ligne.
class LegalScreen extends StatelessWidget {
  const LegalScreen({super.key, required this.title, required this.source});

  final String title;
  final String source;

  @override
  Widget build(BuildContext context) {
    final lines = source.trim().split('\n').where((l) => l.trim().isNotEmpty);
    return Scaffold(
      appBar: AppBar(title: Text(title)),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(20, 8, 20, 32),
        children: [for (final line in lines) _block(line)],
      ),
    );
  }

  Widget _block(String line) {
    if (line.startsWith('# ')) {
      return Padding(
        padding: const EdgeInsets.only(top: 14, bottom: 10),
        child: Text(
          line.substring(2),
          style: const TextStyle(fontSize: 29, fontWeight: FontWeight.w700),
        ),
      );
    }
    if (line.startsWith('## ')) {
      return Padding(
        padding: const EdgeInsets.only(top: 18, bottom: 10),
        child: Text(
          line.substring(3),
          style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w700),
        ),
      );
    }
    if (line.startsWith('- ')) {
      return Padding(
        padding: const EdgeInsets.only(left: 24, bottom: 4),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Container(
              width: 6,
              height: 6,
              margin: const EdgeInsets.only(top: 8, right: 10),
              decoration: const BoxDecoration(
                color: ZenColors.ink,
                shape: BoxShape.circle,
              ),
            ),
            Expanded(child: _Inline(line.substring(2))),
          ],
        ),
      );
    }
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: _Inline(line),
    );
  }
}

const _bodyStyle = TextStyle(fontSize: 16, height: 1.4, color: ZenColors.ink);

class _Inline extends StatelessWidget {
  const _Inline(this.text);

  final String text;

  @override
  Widget build(BuildContext context) {
    final parts = text.split('**');
    return Text.rich(
      TextSpan(
        style: _bodyStyle,
        children: [
          for (var i = 0; i < parts.length; i++)
            TextSpan(
              text: parts[i],
              style: i.isOdd
                  ? const TextStyle(fontWeight: FontWeight.w700)
                  : null,
            ),
        ],
      ),
    );
  }
}
