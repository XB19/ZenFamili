import 'dart:math';

import 'package:flutter/material.dart';

import '../models.dart';
import '../theme.dart';
import '../utils/format.dart';

const _cardWidth = 500.0;
const _cardHeight = 322.0;

/// Visuel de la ZenCard, dessiné pour rester net à toutes les tailles.
/// Les coordonnées internes sont en repère 500 × 322.
class ZenCardView extends StatelessWidget {
  const ZenCardView({
    super.key,
    required this.card,
    this.action,
    this.showBalance = false,
  });

  final ZenCard card;
  final Widget? action;
  final bool showBalance;

  @override
  Widget build(BuildContext context) {
    return AspectRatio(
      aspectRatio: _cardWidth / _cardHeight,
      child: ClipRRect(
        borderRadius: BorderRadius.circular(14),
        child: FittedBox(
          child: SizedBox(
            width: _cardWidth,
            height: _cardHeight,
            child: Stack(
              children: [
                const Positioned.fill(
                  child: CustomPaint(painter: _CardArtPainter()),
                ),
                const _Brand(
                  right: 26,
                  top: 20,
                  size: 34,
                  color: Color(0xFFA6A7AC),
                ),
                const Positioned(left: 28, top: 118, child: _Arrow()),
                const Positioned(left: 50, top: 106, child: _Chip(width: 82)),
                Positioned(
                  right: 22,
                  top: 112,
                  width: 320,
                  child: FittedBox(
                    alignment: Alignment.centerRight,
                    fit: BoxFit.scaleDown,
                    child: Text(
                      card.owner,
                      style: const TextStyle(
                        fontSize: 35,
                        fontWeight: FontWeight.w700,
                        color: Colors.white,
                      ),
                    ),
                  ),
                ),
                Positioned(
                  left: 0,
                  right: 0,
                  top: 186,
                  child: Text(
                    spacedCardNumber(card.number),
                    textAlign: TextAlign.center,
                    style: const TextStyle(
                      fontSize: 31,
                      fontWeight: FontWeight.w600,
                      letterSpacing: 2.2,
                      color: Color(0xFFC6E8CF),
                    ),
                  ),
                ),
                if (showBalance)
                  Positioned(
                    left: 24,
                    top: 16,
                    child: Text(
                      '${money(card.balance)} XOF',
                      style: const TextStyle(
                        fontSize: 29,
                        fontWeight: FontWeight.w800,
                        color: Color(0xFFFFE9D6),
                      ),
                    ),
                  ),
                Positioned(
                  left: 24,
                  top: 250,
                  child: Text(
                    'Expire le ${card.expiry}',
                    style: const TextStyle(
                      fontSize: 20,
                      fontWeight: FontWeight.w700,
                      letterSpacing: .6,
                      color: Colors.white,
                    ),
                  ),
                ),
                const Positioned(
                  left: 20,
                  bottom: 8,
                  child: Text(
                    'Carburants - GPL - Lubrifiants - Boutique - Lavage - Fastfoods - Service',
                    style: TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w600,
                      color: Color(0xFFB6BAD0),
                    ),
                  ),
                ),
                if (action != null)
                  Positioned(right: 24, top: 238, child: action!),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

/// Miniature sans données personnelles, aux couleurs plus vives.
class ZenCardThumbnail extends StatelessWidget {
  const ZenCardThumbnail({super.key, required this.width});

  final double width;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: width,
      child: AspectRatio(
        aspectRatio: 1.55,
        child: ClipRRect(
          borderRadius: BorderRadius.circular(width * .035),
          child: const FittedBox(
            child: SizedBox(
              width: 310,
              height: 200,
              child: Stack(
                children: [
                  Positioned.fill(
                    child: CustomPaint(painter: _CardArtPainter(vivid: true)),
                  ),
                  _Brand(right: 14, top: 14, size: 24, color: Colors.white),
                  Positioned(left: 8, top: 78, child: _Arrow(scale: .55)),
                  Positioned(left: 22, top: 66, child: _Chip(width: 52)),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _Brand extends StatelessWidget {
  const _Brand({
    required this.right,
    required this.top,
    required this.size,
    required this.color,
  });

  final double right;
  final double top;
  final double size;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return Positioned(
      right: right,
      top: top,
      child: Text.rich(
        TextSpan(
          style: TextStyle(fontSize: size, color: color, height: 1),
          children: const [
            TextSpan(
              text: 'ZEN',
              style: TextStyle(fontWeight: FontWeight.w800),
            ),
            TextSpan(
              text: 'CARD',
              style: TextStyle(fontWeight: FontWeight.w600),
            ),
          ],
        ),
      ),
    );
  }
}

class _Arrow extends StatelessWidget {
  const _Arrow({this.scale = 1});

  final double scale;

  @override
  Widget build(BuildContext context) {
    return CustomPaint(
      size: Size(20 * scale, 38 * scale),
      painter: const _ArrowPainter(),
    );
  }
}

class _ArrowPainter extends CustomPainter {
  const _ArrowPainter();

  @override
  void paint(Canvas canvas, Size size) {
    final path = Path()
      ..moveTo(size.width, 0)
      ..lineTo(0, size.height / 2)
      ..lineTo(size.width, size.height)
      ..close();
    canvas.drawPath(path, Paint()..color = const Color(0xFFB9BBC0));
  }

  @override
  bool shouldRepaint(_ArrowPainter oldDelegate) => false;
}

class _Chip extends StatelessWidget {
  const _Chip({required this.width});

  final double width;

  @override
  Widget build(BuildContext context) {
    return CustomPaint(
      size: Size(width, width * .9),
      painter: const _ChipPainter(),
    );
  }
}

class _ChipPainter extends CustomPainter {
  const _ChipPainter();

  @override
  void paint(Canvas canvas, Size s) {
    final body = RRect.fromRectAndRadius(
      Offset.zero & s,
      Radius.circular(s.width * .1),
    );
    canvas.drawRRect(
      body,
      Paint()
        ..shader = const LinearGradient(
          colors: [Color(0xFFC4A871), Color(0xFFA48B59)],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ).createShader(Offset.zero & s),
    );
    final line = Paint()
      ..color = const Color(0xFF7B6237)
      ..style = PaintingStyle.stroke
      ..strokeWidth = s.width * .018;
    final w = s.width, h = s.height;
    final core = RRect.fromRectAndRadius(
      Rect.fromLTRB(w * .34, h * .34, w * .66, h * .66),
      Radius.circular(w * .08),
    );
    canvas.drawRRect(core, line);
    for (final (x1, y1, x2, y2) in [
      (.28, 0.0, .42, .34),
      (.72, 0.0, .58, .34),
      (.28, 1.0, .42, .66),
      (.72, 1.0, .58, .66),
      (0.0, .34, .34, .34),
      (0.0, .66, .34, .66),
      (1.0, .34, .66, .34),
      (1.0, .66, .66, .66),
    ]) {
      canvas.drawLine(Offset(w * x1, h * y1), Offset(w * x2, h * y2), line);
    }
  }

  @override
  bool shouldRepaint(_ChipPainter oldDelegate) => false;
}

class _CardArtPainter extends CustomPainter {
  const _CardArtPainter({this.vivid = false});

  final bool vivid;

  @override
  void paint(Canvas canvas, Size size) {
    final w = size.width, h = size.height;
    final rect = Offset.zero & size;
    final navy = vivid ? const Color(0xFF0B2BD6) : ZenColors.cardNavy;
    final green = vivid ? const Color(0xFF84C041) : ZenColors.cardGreen;
    final deep = vivid ? const Color(0xFF0E5BB8) : ZenColors.cardDeep;

    canvas.drawRect(rect, Paint()..color = navy);

    // Forme sombre en haut à droite.
    canvas.drawCircle(
      Offset(w * 1.02, h * .42),
      h * .36,
      Paint()..color = const Color(0xFF00108F),
    );

    // Anneau ZENER en spirale, comme le logo : vert, croissant bleu, disque.
    canvas.drawCircle(
      Offset(w * .12, h * .295),
      w * .374,
      Paint()
        ..shader = LinearGradient(
          colors: [Color.lerp(green, Colors.black, .35)!, green],
          begin: Alignment.topLeft,
          end: Alignment.centerRight,
        ).createShader(rect),
    );
    canvas.drawCircle(
      Offset(w * .08, h * .40),
      w * .255,
      Paint()
        ..color = vivid ? const Color(0xFF1C7CC4) : const Color(0xFF17608F),
    );
    canvas.drawCircle(Offset(w * .14, h * .50), w * .19, Paint()..color = deep);

    // Arcs clairs de l'anneau.
    final arc = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.4
      ..color = Colors.white.withValues(alpha: .16);
    canvas.drawCircle(Offset(w * .04, h * .62), w * .44, arc);
    canvas.drawCircle(Offset(w * -.02, h * .50), w * .38, arc);

    // Ondes fines autour du numéro de carte.
    final wave = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = .8;
    for (var i = 0; i < 24; i++) {
      final t = i / 23;
      wave.color = Colors.white.withValues(alpha: .10 + .26 * t);
      final path = Path()..moveTo(w * .22, h * (.42 + .42 * t));
      for (var x = .22; x <= 1.01; x += .02) {
        final bump = sin((x - .22) * pi * 1.25) * (.18 - .3 * t);
        final fold = exp(-pow((x - .78) * 7, 2).toDouble()) * .14 * (1 - t);
        path.lineTo(w * x, h * (.42 + .42 * t - bump + fold + (x - .22) * .32));
      }
      canvas.drawPath(path, wave);
    }
  }

  @override
  bool shouldRepaint(_CardArtPainter oldDelegate) => oldDelegate.vivid != vivid;
}
