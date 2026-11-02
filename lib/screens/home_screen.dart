import 'dart:async';

import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../data/mock_data.dart';
import '../models.dart';
import '../state/app_state.dart';
import '../theme.dart';
import '../utils/format.dart';
import '../widgets/common.dart';
import '../widgets/zen_card_view.dart';
import 'catalog_screens.dart';
import 'history_screens.dart';
import 'notifications_screen.dart';
import 'recharge_screen.dart';

class HomeScreen extends StatelessWidget {
  const HomeScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final state = context.watch<AppState>();
    return Scaffold(
      backgroundColor: ZenColors.page,
      appBar: BrandBar(
        subtitle: state.userName,
        onNotifications: () => openNotifications(context),
      ),
      body: ListView(
        padding: EdgeInsets.fromLTRB(
          12,
          0,
          12,
          MediaQuery.paddingOf(context).bottom + 16,
        ),
        children: [
          const _HeroCarousel(),
          const SizedBox(height: 22),
          const Center(
            child: Text(
              'Portefeuille',
              style: TextStyle(fontSize: 20, fontWeight: FontWeight.w600),
            ),
          ),
          const SizedBox(height: 10),
          const _WalletBar(),
          const SizedBox(height: 22),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 6),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                const Text(
                  'Nos Produits',
                  style: TextStyle(fontSize: 20, fontWeight: FontWeight.w600),
                ),
                TextButton.icon(
                  onPressed: () => Navigator.of(context).push(
                    MaterialPageRoute<void>(
                      builder: (_) => const AllCategoriesScreen(),
                    ),
                  ),
                  iconAlignment: IconAlignment.end,
                  style: TextButton.styleFrom(foregroundColor: ZenColors.grey),
                  icon: const Icon(Icons.chevron_right, size: 22),
                  label: const Text(
                    'Tout voir',
                    style: TextStyle(fontSize: 15, fontWeight: FontWeight.w600),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 6),
          const CategoryGrid(),
        ],
      ),
    );
  }
}

class CategoryGrid extends StatelessWidget {
  const CategoryGrid({super.key});

  @override
  Widget build(BuildContext context) {
    return GridView.builder(
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      padding: const EdgeInsets.symmetric(horizontal: 4),
      gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
        crossAxisCount: 2,
        crossAxisSpacing: 12,
        mainAxisSpacing: 14,
        mainAxisExtent: 90,
      ),
      itemCount: MockData.categories.length,
      itemBuilder: (context, i) => _CategoryTile(MockData.categories[i]),
    );
  }
}

class _CategoryTile extends StatelessWidget {
  const _CategoryTile(this.category);

  final Category category;

  @override
  Widget build(BuildContext context) {
    final icon = category.icon;
    return Semantics(
      button: true,
      label: category.title,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: () => Navigator.of(context).push(
          MaterialPageRoute<void>(builder: (_) => CategoryScreen(category)),
        ),
        child: Stack(
          children: [
            Positioned.fill(
              child: CustomPaint(painter: const _NotchedCardPainter()),
            ),
            LayoutBuilder(
              builder: (context, constraints) {
                final narrow = constraints.maxWidth < 180;
                final iconSize = narrow ? 36.0 : 46.0;
                return MediaQuery.withClampedTextScaling(
                  maxScaleFactor: 1.1,
                  child: Padding(
                    padding: EdgeInsets.fromLTRB(narrow ? 8 : 12, 6, 8, 4),
                    child: Row(
                      children: [
                        SizedBox(
                          width: iconSize,
                          child: icon != null
                              ? Image.asset(
                                  icon,
                                  width: iconSize,
                                  height: iconSize,
                                )
                              : category.title.startsWith('Commander')
                              ? ZenCardThumbnail(width: iconSize)
                              : Icon(
                                  Icons.phone_iphone,
                                  size: iconSize,
                                  color: ZenColors.blue,
                                ),
                        ),
                        SizedBox(width: narrow ? 6 : 10),
                        Expanded(
                          child: Column(
                            mainAxisAlignment: MainAxisAlignment.center,
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                category.title,
                                maxLines: 2,
                                overflow: TextOverflow.ellipsis,
                                style: TextStyle(
                                  fontSize: narrow ? 14.5 : 16,
                                  height: 1.15,
                                  fontWeight: FontWeight.w600,
                                  color: ZenColors.ink,
                                ),
                              ),
                              const SizedBox(height: 3),
                              Padding(
                                // Laisse la place au bouton flèche.
                                padding: const EdgeInsets.only(right: 26),
                                child: Text(
                                  category.subtitle,
                                  maxLines: 2,
                                  overflow: TextOverflow.ellipsis,
                                  style: const TextStyle(
                                    fontSize: 12.5,
                                    height: 1.2,
                                    fontWeight: FontWeight.w500,
                                    color: Color(0xFF6B6B6B),
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                );
              },
            ),
            Positioned(
              right: 0,
              bottom: 0,
              child: Container(
                width: 32,
                height: 32,
                decoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(9),
                  border: Border.all(color: ZenColors.blue),
                ),
                child: const Icon(
                  Icons.arrow_right_alt,
                  size: 20,
                  color: ZenColors.blue,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// Carte grise dont le coin inférieur droit est échancré pour le bouton flèche.
class _NotchedCardPainter extends CustomPainter {
  const _NotchedCardPainter();

  @override
  void paint(Canvas canvas, Size s) {
    const r = 24.0;
    const cut = 36.0;
    const soft = 14.0;
    final w = s.width, h = s.height;
    final path = Path()
      ..moveTo(r, 0)
      ..lineTo(w - r, 0)
      ..quadraticBezierTo(w, 0, w, r)
      ..lineTo(w, h - cut - soft)
      ..quadraticBezierTo(w, h - cut, w - soft, h - cut)
      ..lineTo(w - cut + soft, h - cut)
      ..quadraticBezierTo(w - cut, h - cut, w - cut, h - cut + soft)
      ..lineTo(w - cut, h - soft)
      ..quadraticBezierTo(w - cut, h, w - cut - soft, h)
      ..lineTo(r, h)
      ..quadraticBezierTo(0, h, 0, h - r)
      ..lineTo(0, r)
      ..quadraticBezierTo(0, 0, r, 0)
      ..close();
    canvas.drawPath(path, Paint()..color = ZenColors.productCard);
  }

  @override
  bool shouldRepaint(_NotchedCardPainter oldDelegate) => false;
}

class _WalletBar extends StatefulWidget {
  const _WalletBar();

  @override
  State<_WalletBar> createState() => _WalletBarState();
}

class _WalletBarState extends State<_WalletBar> {
  bool _open = false;

  void _needCard(BuildContext context) =>
      showMessage(context, 'Ajoutez une ZenCard pour continuer.');

  @override
  Widget build(BuildContext context) {
    final card = context.watch<AppState>().primaryCard;
    return Column(
      children: [
        SizedBox(
          height: 88,
          child: Stack(
            alignment: Alignment.center,
            children: [
              Row(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Expanded(
                    child: _WalletPill(
                      label: 'Recharger',
                      icon: Icons.add,
                      color: ZenColors.blue,
                      leading: true,
                      onTap: () => card == null
                          ? _needCard(context)
                          : Navigator.of(context).push(
                              MaterialPageRoute<void>(
                                builder: (_) => RechargeScreen(card: card),
                              ),
                            ),
                    ),
                  ),
                  Expanded(
                    child: _WalletPill(
                      label: 'Historiques',
                      icon: Icons.history,
                      color: ZenColors.green,
                      leading: false,
                      onTap: () => card == null
                          ? _needCard(context)
                          : Navigator.of(context).push(
                              MaterialPageRoute<void>(
                                builder: (_) => TransactionsScreen(card: card),
                              ),
                            ),
                    ),
                  ),
                ],
              ),
              Container(
                width: 86,
                height: 86,
                alignment: Alignment.center,
                decoration: const BoxDecoration(
                  color: ZenColors.page,
                  shape: BoxShape.circle,
                ),
                child: Material(
                  color: Colors.white,
                  shape: const CircleBorder(
                    side: BorderSide(color: ZenColors.ink),
                  ),
                  child: InkWell(
                    customBorder: const CircleBorder(),
                    onTap: () => setState(() => _open = !_open),
                    child: SizedBox(
                      width: 60,
                      height: 60,
                      child: AnimatedRotation(
                        turns: _open ? .5 : 0,
                        duration: const Duration(milliseconds: 200),
                        child: Icon(
                          Icons.keyboard_arrow_down,
                          size: 32,
                          semanticLabel: _open
                              ? 'Masquer le solde'
                              : 'Afficher le solde',
                        ),
                      ),
                    ),
                  ),
                ),
              ),
            ],
          ),
        ),
        AnimatedSize(
          duration: const Duration(milliseconds: 200),
          alignment: Alignment.topCenter,
          child: !_open
              ? const SizedBox(width: double.infinity)
              : Padding(
                  padding: const EdgeInsets.only(top: 10),
                  child: Container(
                    width: double.infinity,
                    padding: const EdgeInsets.symmetric(vertical: 12),
                    decoration: BoxDecoration(
                      color: ZenColors.tint,
                      borderRadius: BorderRadius.circular(16),
                    ),
                    child: Text(
                      card == null
                          ? 'Aucune ZenCard'
                          : 'Solde : ${money(card.balance)} XOF',
                      textAlign: TextAlign.center,
                      style: const TextStyle(
                        fontSize: 18,
                        fontWeight: FontWeight.w700,
                        color: ZenColors.blue,
                      ),
                    ),
                  ),
                ),
        ),
      ],
    );
  }
}

class _WalletPill extends StatelessWidget {
  const _WalletPill({
    required this.label,
    required this.icon,
    required this.color,
    required this.leading,
    required this.onTap,
  });

  final String label;
  final IconData icon;
  final Color color;
  final bool leading;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final badge = Container(
      width: 50,
      height: 50,
      decoration: BoxDecoration(
        shape: BoxShape.circle,
        border: Border.all(color: Colors.white),
      ),
      child: Icon(icon, color: Colors.white, size: 30),
    );
    final text = Flexible(
      child: FittedBox(
        fit: BoxFit.scaleDown,
        child: Text(
          label,
          style: const TextStyle(
            color: Colors.white,
            fontSize: 17,
            fontWeight: FontWeight.w600,
          ),
        ),
      ),
    );
    return Material(
      color: color,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.horizontal(
          left: leading ? const Radius.circular(44) : Radius.zero,
          right: leading ? Radius.zero : const Radius.circular(44),
        ),
      ),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: Padding(
          padding: EdgeInsets.fromLTRB(
            leading ? 12 : 44,
            0,
            leading ? 44 : 12,
            0,
          ),
          child: Row(
            mainAxisAlignment: leading
                ? MainAxisAlignment.start
                : MainAxisAlignment.end,
            children: leading
                ? [badge, const SizedBox(width: 8), text]
                : [text, const SizedBox(width: 8), badge],
          ),
        ),
      ),
    );
  }
}

class _HeroCarousel extends StatefulWidget {
  const _HeroCarousel();

  @override
  State<_HeroCarousel> createState() => _HeroCarouselState();
}

class _HeroCarouselState extends State<_HeroCarousel> {
  static const _slideCount = 4;
  final _controller = PageController();
  Timer? _timer;
  int _page = 0;

  @override
  void initState() {
    super.initState();
    _timer = Timer.periodic(const Duration(seconds: 5), (_) {
      if (!_controller.hasClients) return;
      _controller.animateToPage(
        (_page + 1) % _slideCount,
        duration: const Duration(milliseconds: 450),
        curve: Curves.easeInOut,
      );
    });
  }

  @override
  void dispose() {
    _timer?.cancel();
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AspectRatio(
      aspectRatio: 883 / 380,
      child: ClipRRect(
        borderRadius: BorderRadius.circular(22),
        child: Stack(
          children: [
            PageView(
              controller: _controller,
              onPageChanged: (i) => setState(() => _page = i),
              children: [
                Image.asset(
                  'assets/images/hero_oasis.jpg',
                  fit: BoxFit.cover,
                  semanticLabel: 'Oasis ZENER, véritable carrefour de rencontre et de vie sociale',
                ),
                const _BrandSlide(
                  title: 'BONICI',
                  text: 'Pizzas, burgers, chawarmas et plats locaux',
                  colors: [ZenColors.cardNavy, ZenColors.blue],
                ),
                const _BrandSlide(
                  title: 'BOUTIQUES DABA',
                  text: 'Poulets, gésiers, ailes et produits avicoles',
                  colors: [Color(0xFF3E7A2B), ZenColors.green],
                ),
                const _BrandSlide(
                  title: 'ZENCARD',
                  text: 'Paiement ultra-rapide via QR Code',
                  colors: [ZenColors.blue, ZenColors.green],
                ),
              ],
            ),
            Positioned(
              right: 14,
              bottom: 10,
              child: Row(
                children: [
                  for (var i = 0; i < _slideCount; i++)
                    Container(
                      width: 9,
                      height: 9,
                      margin: const EdgeInsets.only(left: 4),
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        color: Colors.white.withValues(
                          alpha: i == _page ? 1 : .45,
                        ),
                      ),
                    ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _BrandSlide extends StatelessWidget {
  const _BrandSlide({
    required this.title,
    required this.text,
    required this.colors,
  });

  final String title;
  final String text;
  final List<Color> colors;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.fromLTRB(20, 16, 20, 20),
      decoration: BoxDecoration(gradient: LinearGradient(colors: colors)),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisAlignment: MainAxisAlignment.end,
        children: [
          Text(
            title,
            style: const TextStyle(
              color: Colors.white,
              fontSize: 22,
              fontWeight: FontWeight.w700,
            ),
          ),
          const SizedBox(height: 4),
          Text(text, style: const TextStyle(color: Colors.white, fontSize: 15)),
        ],
      ),
    );
  }
}
