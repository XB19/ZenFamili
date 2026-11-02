import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../models.dart';
import '../state/app_state.dart';
import '../theme.dart';
import '../utils/format.dart';
import '../widgets/common.dart';
import '../widgets/search_scaffold.dart';
import '../widgets/zen_card_view.dart';
import 'home_screen.dart';

class AllCategoriesScreen extends StatelessWidget {
  const AllCategoriesScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: ZenColors.page,
      appBar: AppBar(title: const Text('Nos Produits')),
      body: ListView(
        padding: const EdgeInsets.all(12),
        children: const [CategoryGrid()],
      ),
    );
  }
}

class CategoryScreen extends StatelessWidget {
  const CategoryScreen(this.category, {super.key});

  final Category category;

  @override
  Widget build(BuildContext context) {
    return SearchScaffold(
      title: category.title,
      backgroundColor: const Color(0xFFF5F5F5),
      builder: (context, query) {
        final products = category.products
            .where((p) => p.name.toLowerCase().contains(query))
            .toList();
        if (products.isEmpty) {
          return const EmptyMessage('Aucun produit disponible pour le moment.');
        }
        return ListView.separated(
          padding: const EdgeInsets.fromLTRB(10, 16, 10, 24),
          itemCount: products.length,
          separatorBuilder: (_, _) => const SizedBox(height: 8),
          itemBuilder: (context, i) => _ProductTile(products[i]),
        );
      },
    );
  }
}

class _ProductTile extends StatelessWidget {
  const _ProductTile(this.product);

  final Product product;

  @override
  Widget build(BuildContext context) {
    final unit = product.unit;
    return Material(
      color: Colors.white,
      borderRadius: BorderRadius.circular(14),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: () => Navigator.of(
          context,
        ).push(MaterialPageRoute<void>(builder: (_) => ProductScreen(product))),
        child: Padding(
          padding: const EdgeInsets.fromLTRB(16, 28, 16, 28),
          child: Row(
            children: [
              SizedBox(
                width: 70,
                height: 62,
                child: Image.asset(product.images.first, fit: BoxFit.contain),
              ),
              const SizedBox(width: 16),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Expanded(
                          child: Text(
                            product.name,
                            style: const TextStyle(
                              fontSize: 19,
                              fontWeight: FontWeight.w600,
                              color: ZenColors.ink,
                            ),
                          ),
                        ),
                        const Icon(
                          Icons.arrow_right_alt,
                          color: ZenColors.blue,
                          size: 26,
                        ),
                      ],
                    ),
                    const SizedBox(height: 2),
                    Text(
                      product.subtitle,
                      style: const TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.w500,
                      ),
                    ),
                    const SizedBox(height: 8),
                    Text(
                      '${money(product.price)} XOF${unit == null ? '' : ' / $unit'}',
                      style: const TextStyle(
                        fontSize: 17,
                        fontWeight: FontWeight.w600,
                        color: ZenColors.blue,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class ProductScreen extends StatefulWidget {
  const ProductScreen(this.product, {super.key});

  final Product product;

  @override
  State<ProductScreen> createState() => _ProductScreenState();
}

class _ProductScreenState extends State<ProductScreen> {
  int _image = 0;
  int _quantity = 1;
  bool _favorite = false;

  @override
  Widget build(BuildContext context) {
    final product = widget.product;
    final unit = product.unit;
    final images = product.images;
    return Scaffold(
      appBar: AppBar(
        title: const Text(
          'Retour',
          style: TextStyle(fontWeight: FontWeight.w600),
        ),
        actions: [
          IconButton(
            tooltip: 'Favori',
            onPressed: () => setState(() => _favorite = !_favorite),
            icon: Icon(
              _favorite ? Icons.favorite : Icons.favorite_border,
              size: 28,
              color: _favorite ? ZenColors.danger : null,
            ),
          ),
          const SizedBox(width: 8),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.symmetric(horizontal: 16),
        children: [
          const SizedBox(height: 14),
          SizedBox(
            height: 200,
            child: Row(
              children: [
                Column(
                  children: [
                    for (var i = 0; i < images.length; i++)
                      _Thumbnail(
                        image: images[i],
                        selected: i == _image,
                        onTap: () => setState(() => _image = i),
                      ),
                  ],
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: Image.asset(images[_image], fit: BoxFit.contain),
                ),
              ],
            ),
          ),
          Align(
            alignment: Alignment.centerRight,
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 5),
              decoration: BoxDecoration(
                color: const Color(0xFF7D7D7D),
                borderRadius: BorderRadius.circular(6),
              ),
              child: Text(
                '${_image + 1}/${images.length}',
                style: const TextStyle(
                  color: Colors.white,
                  fontSize: 13,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ),
          ),
          const SizedBox(height: 22),
          Text(
            product.name,
            style: const TextStyle(
              fontSize: 23,
              fontWeight: FontWeight.w600,
              color: ZenColors.blue,
            ),
          ),
          const SizedBox(height: 12),
          Padding(
            padding: const EdgeInsets.only(left: 6),
            child: Text(
              '${money(product.price)} XOF${unit == null ? '' : ' / $unit'}',
              style: const TextStyle(fontSize: 31, fontWeight: FontWeight.w700),
            ),
          ),
          const SizedBox(height: 18),
          const Text(
            'Description',
            style: TextStyle(fontSize: 18, fontWeight: FontWeight.w600),
          ),
          const SizedBox(height: 8),
          Text(
            product.description,
            style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w500),
          ),
          const SizedBox(height: 22),
          OutlinedPanel(
            padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 22),
            child: Row(
              children: [
                _QuantityButton(
                  icon: Icons.remove,
                  color: ZenColors.blue,
                  label: 'Diminuer la quantité',
                  onTap: _quantity > 1
                      ? () => setState(() => _quantity--)
                      : null,
                ),
                Expanded(
                  child: Column(
                    children: [
                      Text(
                        unit == null ? '$_quantity' : '$_quantity $unit(s)',
                        style: const TextStyle(
                          fontSize: 25,
                          fontWeight: FontWeight.w600,
                          color: ZenColors.blue,
                        ),
                      ),
                      Text(
                        '${money(product.price * _quantity)}  F CFA',
                        style: const TextStyle(
                          fontSize: 18,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ],
                  ),
                ),
                _QuantityButton(
                  icon: Icons.add,
                  color: ZenColors.green,
                  label: 'Augmenter la quantité',
                  onTap: () => setState(() => _quantity++),
                ),
              ],
            ),
          ),
          const SizedBox(height: 16),
        ],
      ),
      bottomNavigationBar: BottomAction(
        label: 'Acheter',
        onPressed: () => Navigator.of(context).push(
          MaterialPageRoute<void>(
            builder: (_) =>
                CheckoutScreen(product: product, quantity: _quantity),
          ),
        ),
      ),
    );
  }
}

class _Thumbnail extends StatelessWidget {
  const _Thumbnail({
    required this.image,
    required this.selected,
    required this.onTap,
  });

  final String image;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        width: 54,
        height: 56,
        margin: const EdgeInsets.only(bottom: 7),
        padding: const EdgeInsets.all(5),
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: selected ? ZenColors.blue : ZenColors.grey),
        ),
        child: Image.asset(image, fit: BoxFit.contain),
      ),
    );
  }
}

class _QuantityButton extends StatelessWidget {
  const _QuantityButton({
    required this.icon,
    required this.color,
    required this.label,
    required this.onTap,
  });

  final IconData icon;
  final Color color;
  final String label;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: color,
      elevation: 1,
      borderRadius: BorderRadius.circular(12),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: SizedBox(
          width: 54,
          height: 54,
          child: Icon(
            icon,
            color: Colors.white,
            semanticLabel: label,
            size: 30,
          ),
        ),
      ),
    );
  }
}

class CheckoutScreen extends StatefulWidget {
  const CheckoutScreen({
    super.key,
    required this.product,
    required this.quantity,
  });

  final Product product;
  final int quantity;

  @override
  State<CheckoutScreen> createState() => _CheckoutScreenState();
}

class _CheckoutScreenState extends State<CheckoutScreen> {
  final _formKey = GlobalKey<FormState>();
  final _name = TextEditingController();
  final _phone = TextEditingController();
  ZenCard? _card;
  bool _gift = false;

  @override
  void dispose() {
    _name.dispose();
    _phone.dispose();
    super.dispose();
  }

  Future<void> _chooseCard(List<ZenCard> cards) async {
    if (cards.length < 2) {
      showMessage(context, 'Vous n\'avez qu\'une seule ZenCard.');
      return;
    }
    final picked = await showModalBottomSheet<ZenCard>(
      context: context,
      builder: (context) => SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            for (final card in cards)
              ListTile(
                leading: const ZenCardThumbnail(width: 56),
                title: Text(card.owner),
                subtitle: Text(
                  '${spacedCardNumber(card.number)} — ${money(card.balance)} XOF',
                ),
                onTap: () => Navigator.pop(context, card),
              ),
          ],
        ),
      ),
    );
    if (picked != null) setState(() => _card = picked);
  }

  Future<void> _submit(ZenCard? card) async {
    if (card == null) {
      showMessage(context, 'Ajoutez une ZenCard pour continuer.');
      return;
    }
    if (_gift && !_formKey.currentState!.validate()) return;
    final done = context.read<AppState>().purchase(
      card: card,
      product: widget.product,
      quantity: widget.quantity,
      beneficiary: _gift ? _name.text.trim() : null,
    );
    if (!done) {
      showMessage(context, 'Solde insuffisant. Rechargez votre ZenCard.');
      return;
    }
    await showSuccessSheet(
      context,
      title: 'Achat validé',
      message: _gift
          ? 'Votre cadeau pour ${_name.text.trim()} est enregistré.'
          : 'Retrouvez votre achat dans vos commandes.',
    );
    if (!mounted) return;
    context.read<AppState>().setTab(AppState.ordersTab);
    Navigator.of(context).popUntil((route) => route.isFirst);
  }

  @override
  Widget build(BuildContext context) {
    final state = context.watch<AppState>();
    final card = _card ?? state.primaryCard;
    final product = widget.product;
    final total = product.price * widget.quantity;
    return Scaffold(
      appBar: AppBar(
        title: const Text(
          'Retour',
          style: TextStyle(fontWeight: FontWeight.w600),
        ),
      ),
      body: Form(
        key: _formKey,
        child: ListView(
          padding: const EdgeInsets.fromLTRB(10, 12, 10, 16),
          children: [
            OutlinedPanel(
              padding: const EdgeInsets.all(24),
              child: Column(
                children: [
                  Row(
                    children: [
                      Container(
                        width: 54,
                        height: 54,
                        padding: const EdgeInsets.all(3),
                        decoration: BoxDecoration(
                          color: ZenColors.tint,
                          borderRadius: BorderRadius.circular(8),
                        ),
                        child: Image.asset(product.images.first),
                      ),
                      const SizedBox(width: 14),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              product.name,
                              style: const TextStyle(
                                fontSize: 23,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                            Text(
                              'Quantité: ${widget.quantity}',
                              style: const TextStyle(
                                fontSize: 16,
                                fontWeight: FontWeight.w600,
                                color: ZenColors.blue,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                  const Padding(
                    padding: EdgeInsets.symmetric(vertical: 16),
                    child: Divider(color: ZenColors.blue, height: 1),
                  ),
                  _PriceRow('Prix unitaire:', '${money(product.price)} FCFA'),
                  const SizedBox(height: 10),
                  const _PriceRow('Taxes:', '0 FCFA'),
                  const SizedBox(height: 16),
                  _PriceRow(
                    'Total à payer:',
                    '${money(total)} FCFA',
                    strong: true,
                  ),
                ],
              ),
            ),
            const SizedBox(height: 16),
            OutlinedPanel(
              padding: const EdgeInsets.fromLTRB(10, 12, 10, 12),
              child: Row(
                children: [
                  const ZenCardThumbnail(width: 80),
                  const SizedBox(width: 14),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          card?.owner ?? 'Aucune ZenCard',
                          style: const TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                        if (card != null)
                          FittedBox(
                            child: Text(
                              card.number,
                              style: const TextStyle(
                                fontSize: 15,
                                fontWeight: FontWeight.w700,
                                color: ZenColors.blue,
                              ),
                            ),
                          ),
                      ],
                    ),
                  ),
                  const SizedBox(width: 8),
                  PillButton(
                    label: 'Modifier',
                    onPressed: () => _chooseCard(state.cards),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 16),
            OutlinedPanel(
              padding: EdgeInsets.zero,
              child: CheckboxListTile(
                value: _gift,
                onChanged: (v) => setState(() => _gift = v ?? false),
                contentPadding: const EdgeInsets.symmetric(
                  horizontal: 18,
                  vertical: 8,
                ),
                activeColor: ZenColors.blue,
                secondary: const Icon(
                  Icons.card_giftcard,
                  size: 40,
                  color: ZenColors.blue,
                ),
                title: const Text(
                  'L\'offrir en tant que cadeau ?',
                  style: TextStyle(fontSize: 16, fontWeight: FontWeight.w600),
                ),
              ),
            ),
            if (_gift)
              OutlinedPanel(
                color: const Color(0xFFF4F8FC),
                child: Column(
                  children: [
                    ZenField(
                      controller: _name,
                      hint: 'Nom et Prénoms du bénéficiaire',
                      icon: Icons.person_outline,
                      validator: (v) => (v ?? '').trim().isEmpty
                          ? 'Renseignez le nom du bénéficiaire'
                          : null,
                    ),
                    const SizedBox(height: 12),
                    ZenField(
                      controller: _phone,
                      hint: 'Téléphone du bénéficiaire',
                      icon: Icons.phone_iphone,
                      keyboardType: TextInputType.phone,
                      validator: (v) => (v ?? '').trim().length < 8
                          ? 'Numéro de téléphone invalide'
                          : null,
                    ),
                  ],
                ),
              ),
          ],
        ),
      ),
      bottomNavigationBar: BottomAction(
        label: 'Valider l\'achat',
        onPressed: () => _submit(card),
      ),
    );
  }
}

class _PriceRow extends StatelessWidget {
  const _PriceRow(this.label, this.value, {this.strong = false});

  final String label;
  final String value;
  final bool strong;

  @override
  Widget build(BuildContext context) {
    final style = TextStyle(
      fontSize: 18,
      fontWeight: FontWeight.w600,
      color: strong ? Colors.black : const Color(0xFF777777),
    );
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(label, style: style),
        Text(value, style: style),
      ],
    );
  }
}
