import 'package:flutter/material.dart';

import '../theme.dart';

class ZenNavItem {
  const ZenNavItem(this.label, this.icon);

  final String label;
  final IconData icon;
}

/// Barre de navigation dont l'onglet actif se loge dans une encoche circulaire.
class ZenBottomNav extends StatelessWidget {
  const ZenBottomNav({
    super.key,
    required this.items,
    required this.index,
    required this.onSelected,
  });

  final List<ZenNavItem> items;
  final int index;
  final ValueChanged<int> onSelected;

  static const _barHeight = 74.0;
  static const _bubble = 54.0;
  static const _overflow = 17.0;
  static const _duration = Duration(milliseconds: 280);

  @override
  Widget build(BuildContext context) {
    final bottomInset = MediaQuery.paddingOf(context).bottom;
    return SizedBox(
      height: _barHeight + _overflow + bottomInset,
      child: LayoutBuilder(
        builder: (context, constraints) {
          final slot = constraints.maxWidth / items.length;
          return TweenAnimationBuilder<double>(
            tween: Tween(end: index.toDouble()),
            duration: _duration,
            curve: Curves.easeOutCubic,
            builder: (context, value, _) {
              final notchX = slot * (value + .5);
              return Stack(
                clipBehavior: Clip.none,
                children: [
                  Positioned.fill(
                    child: CustomPaint(
                      painter: _NavBarPainter(notchX: notchX, top: _overflow),
                    ),
                  ),
                  Positioned(
                    left: 0,
                    right: 0,
                    top: _overflow,
                    height: _barHeight,
                    child: Row(
                      children: [
                        for (var i = 0; i < items.length; i++)
                          Expanded(
                            child: _NavButton(
                              item: items[i],
                              selected: i == index,
                              onTap: () => onSelected(i),
                            ),
                          ),
                      ],
                    ),
                  ),
                  Positioned(
                    left: notchX - _bubble / 2,
                    top: 0,
                    child: _Bubble(
                      icon: items[index].icon,
                      label: items[index].label,
                    ),
                  ),
                ],
              );
            },
          );
        },
      ),
    );
  }
}

class _Bubble extends StatelessWidget {
  const _Bubble({required this.icon, required this.label});

  final IconData icon;
  final String label;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      label: label,
      selected: true,
      child: Container(
        width: ZenBottomNav._bubble,
        height: ZenBottomNav._bubble,
        decoration: const BoxDecoration(
          color: ZenColors.blue,
          shape: BoxShape.circle,
        ),
        child: Icon(icon, color: Colors.white, size: 25),
      ),
    );
  }
}

class _NavButton extends StatelessWidget {
  const _NavButton({
    required this.item,
    required this.selected,
    required this.onTap,
  });

  final ZenNavItem item;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return InkResponse(
      onTap: onTap,
      child: AnimatedOpacity(
        duration: const Duration(milliseconds: 150),
        opacity: selected ? 0 : 1,
        child: MediaQuery.withClampedTextScaling(
          maxScaleFactor: 1.1,
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(item.icon, color: ZenColors.slate, size: 24),
              const SizedBox(height: 6),
              Text(
                item.label,
                style: const TextStyle(
                  fontSize: 15,
                  fontWeight: FontWeight.w500,
                  color: ZenColors.slate,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _NavBarPainter extends CustomPainter {
  const _NavBarPainter({required this.notchX, required this.top});

  final double notchX;
  final double top;

  @override
  void paint(Canvas canvas, Size size) {
    const rim = 7.0;
    const shoulder = 12.0;
    final radius = ZenBottomNav._bubble / 2 + rim;
    final centreY = ZenBottomNav._bubble / 2;
    final bar = Path()
      ..addRect(Rect.fromLTWH(0, top, size.width, size.height - top));
    final notch = Path()
      ..addOval(
        Rect.fromCircle(center: Offset(notchX, centreY), radius: radius),
      );
    final body = Path.combine(PathOperation.difference, bar, notch);
    canvas.drawPath(body, Paint()..color = ZenColors.navBar);
    // Liseré opaque : le contenu ne doit pas transparaître autour de la bulle.
    canvas.drawCircle(
      Offset(notchX, centreY),
      radius,
      Paint()..color = ZenColors.page,
    );

    // Adoucit les épaules de l'encoche, comme sur les maquettes.
    final mask = Paint()..color = ZenColors.navBar;
    for (final side in [-1.0, 1.0]) {
      final x = notchX + side * (radius - 3);
      final fillet = Path()
        ..moveTo(x + side * (shoulder + 4), top)
        ..quadraticBezierTo(x + side * 3, top, x, top + 9)
        ..lineTo(x + side * (shoulder + 4), top + 9)
        ..close();
      canvas.drawPath(fillet, mask);
    }
  }

  @override
  bool shouldRepaint(_NavBarPainter oldDelegate) =>
      oldDelegate.notchX != notchX;
}
