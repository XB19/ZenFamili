import 'package:flutter/material.dart';

import '../theme.dart';

void showMessage(BuildContext context, String message) {
  ScaffoldMessenger.of(context)
    ..hideCurrentSnackBar()
    ..showSnackBar(SnackBar(content: Text(message)));
}

/// Barre de titre à deux lignes : logo ZenFamili + sous-titre de l'onglet.
class BrandBar extends StatelessWidget implements PreferredSizeWidget {
  const BrandBar({
    super.key,
    required this.subtitle,
    required this.onNotifications,
    this.onRefresh,
  });

  final String subtitle;
  final VoidCallback onNotifications;
  final VoidCallback? onRefresh;

  @override
  Size get preferredSize => const Size.fromHeight(74);

  @override
  Widget build(BuildContext context) {
    return AppBar(
      automaticallyImplyLeading: false,
      titleSpacing: 16,
      toolbarHeight: 74,
      centerTitle: false,
      title: Row(
        children: [
          Image.asset('assets/images/logo_ring.png', width: 40, height: 40),
          const SizedBox(width: 12),
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            mainAxisSize: MainAxisSize.min,
            children: [
              const BrandName(),
              Text(
                subtitle,
                style: const TextStyle(
                  fontSize: 13,
                  fontWeight: FontWeight.w600,
                  color: ZenColors.ink,
                ),
              ),
            ],
          ),
        ],
      ),
      actions: [
        IconButton(
          onPressed: onNotifications,
          tooltip: 'Notifications',
          icon: const Icon(Icons.notifications_none_rounded, size: 28),
        ),
        if (onRefresh != null)
          IconButton(
            onPressed: onRefresh,
            tooltip: 'Actualiser',
            icon: const Icon(Icons.refresh_rounded, size: 27),
          ),
        const SizedBox(width: 6),
      ],
    );
  }
}

class BrandName extends StatelessWidget {
  const BrandName({super.key, this.size = 22});

  final double size;

  @override
  Widget build(BuildContext context) {
    return Text.rich(
      TextSpan(
        style: TextStyle(
          fontSize: size,
          fontWeight: FontWeight.w700,
          height: 1.1,
        ),
        children: const [
          TextSpan(
            text: 'Zen',
            style: TextStyle(color: ZenColors.blue),
          ),
          TextSpan(
            text: 'Famili',
            style: TextStyle(color: ZenColors.green),
          ),
        ],
      ),
    );
  }
}

class PrimaryButton extends StatelessWidget {
  const PrimaryButton({
    super.key,
    required this.label,
    required this.onPressed,
  });

  final String label;
  final VoidCallback? onPressed;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: double.infinity,
      height: 72,
      child: FilledButton(
        onPressed: onPressed,
        style: FilledButton.styleFrom(
          backgroundColor: ZenColors.blue,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(22),
          ),
        ),
        child: Text(
          label,
          style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w600),
        ),
      ),
    );
  }
}

/// Bouton principal épinglé en bas d'écran.
class BottomAction extends StatelessWidget {
  const BottomAction({super.key, required this.label, required this.onPressed});

  final String label;
  final VoidCallback? onPressed;

  @override
  Widget build(BuildContext context) {
    return SafeArea(
      minimum: const EdgeInsets.fromLTRB(14, 8, 14, 12),
      child: PrimaryButton(label: label, onPressed: onPressed),
    );
  }
}

/// Bouton compact « Modifier ».
class PillButton extends StatelessWidget {
  const PillButton({
    super.key,
    required this.label,
    required this.onPressed,
    this.color = ZenColors.blue,
  });

  final String label;
  final VoidCallback onPressed;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return FilledButton(
      onPressed: onPressed,
      style: FilledButton.styleFrom(
        backgroundColor: color,
        elevation: 2,
        shadowColor: Colors.black38,
        padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 12),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
      ),
      child: Text(
        label,
        style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w600),
      ),
    );
  }
}

/// Bouton flottant étendu (« Ajouter une carte », « Nouvelle réclamation »).
class ZenFab extends StatelessWidget {
  const ZenFab({
    super.key,
    required this.icon,
    required this.label,
    required this.onPressed,
  });

  final IconData icon;
  final String label;
  final VoidCallback onPressed;

  @override
  Widget build(BuildContext context) {
    return FloatingActionButton.extended(
      heroTag: null,
      onPressed: onPressed,
      backgroundColor: ZenColors.blue,
      foregroundColor: Colors.white,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24)),
      icon: Icon(icon),
      label: Text(
        label,
        style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w600),
      ),
    );
  }
}

/// Champ à fond bleu pâle et trait inférieur, utilisé dans tous les formulaires.
class ZenField extends StatelessWidget {
  const ZenField({
    super.key,
    required this.hint,
    this.controller,
    this.icon,
    this.prefix,
    this.keyboardType,
    this.maxLines = 1,
    this.onClear,
    this.onChanged,
    this.validator,
  });

  final String hint;
  final TextEditingController? controller;
  final IconData? icon;
  final Widget? prefix;
  final TextInputType? keyboardType;
  final int maxLines;
  final VoidCallback? onClear;
  final ValueChanged<String>? onChanged;
  final FormFieldValidator<String>? validator;

  @override
  Widget build(BuildContext context) {
    return TextFormField(
      controller: controller,
      keyboardType: keyboardType,
      maxLines: maxLines,
      textAlignVertical: TextAlignVertical.center,
      onChanged: onChanged,
      validator: validator,
      style: const TextStyle(
        fontSize: 16,
        fontWeight: FontWeight.w600,
        color: ZenColors.blue,
      ),
      decoration: zenInputDecoration(
        hint: hint,
        prefixIcon:
            prefix ?? (icon == null ? null : Icon(icon, color: ZenColors.blue)),
        suffixIcon: onClear == null
            ? null
            : IconButton(
                onPressed: onClear,
                tooltip: 'Effacer',
                icon: const Icon(Icons.highlight_off, color: ZenColors.blue),
              ),
      ),
    );
  }
}

InputDecoration zenInputDecoration({
  String? hint,
  String? label,
  Widget? prefixIcon,
  Widget? suffixIcon,
}) {
  const radius = BorderRadius.vertical(
    top: Radius.circular(18),
    bottom: Radius.circular(14),
  );
  OutlineInputBorder line(Color color) => OutlineInputBorder(
    borderRadius: radius,
    borderSide: BorderSide(color: color, width: 0),
  );
  return InputDecoration(
    filled: true,
    fillColor: ZenColors.tint,
    hintText: hint,
    labelText: label,
    floatingLabelBehavior: FloatingLabelBehavior.always,
    labelStyle: const TextStyle(
      fontWeight: FontWeight.w600,
      color: ZenColors.blue,
    ),
    hintStyle: TextStyle(
      fontSize: 16,
      fontWeight: FontWeight.w600,
      color: ZenColors.blue.withValues(alpha: .78),
    ),
    prefixIcon: prefixIcon,
    suffixIcon: suffixIcon,
    contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 22),
    border: line(Colors.transparent),
    enabledBorder: const UnderlineInputBorder(
      borderRadius: radius,
      borderSide: BorderSide(color: ZenColors.blue, width: 2),
    ),
    focusedBorder: const UnderlineInputBorder(
      borderRadius: radius,
      borderSide: BorderSide(color: ZenColors.blue, width: 3),
    ),
    errorBorder: const UnderlineInputBorder(
      borderRadius: radius,
      borderSide: BorderSide(color: ZenColors.danger, width: 2),
    ),
    focusedErrorBorder: const UnderlineInputBorder(
      borderRadius: radius,
      borderSide: BorderSide(color: ZenColors.danger, width: 3),
    ),
  );
}

class SectionTitle extends StatelessWidget {
  const SectionTitle(this.text, {super.key});

  final String text;

  @override
  Widget build(BuildContext context) {
    return Text(
      text,
      style: const TextStyle(
        fontSize: 19,
        fontWeight: FontWeight.w600,
        color: ZenColors.inkSoft,
      ),
    );
  }
}

/// Carte à fine bordure bleue (paiement, FAQ, type de carburant…).
class OutlinedPanel extends StatelessWidget {
  const OutlinedPanel({
    super.key,
    required this.child,
    this.padding = const EdgeInsets.all(14),
    this.color = Colors.white,
  });

  final Widget child;
  final EdgeInsetsGeometry padding;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: color,
      clipBehavior: Clip.antiAlias,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(16),
        side: const BorderSide(color: Color(0xFF9CC5E6)),
      ),
      child: Padding(padding: padding, child: child),
    );
  }
}

class EmptyMessage extends StatelessWidget {
  const EmptyMessage(this.text, {super.key});

  final String text;

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(24),
        child: Text(
          text,
          textAlign: TextAlign.center,
          style: const TextStyle(fontSize: 16, color: ZenColors.ink),
        ),
      ),
    );
  }
}

Future<bool> confirmDialog(
  BuildContext context, {
  required String title,
  required String message,
  required String action,
  bool destructive = false,
}) async {
  final result = await showDialog<bool>(
    context: context,
    builder: (context) => AlertDialog(
      title: Text(title),
      content: Text(message),
      actions: [
        TextButton(
          onPressed: () => Navigator.pop(context, false),
          child: const Text('Annuler'),
        ),
        TextButton(
          onPressed: () => Navigator.pop(context, true),
          style: TextButton.styleFrom(
            foregroundColor: destructive ? ZenColors.danger : ZenColors.blue,
          ),
          child: Text(action),
        ),
      ],
    ),
  );
  return result ?? false;
}

/// Confirmation après une opération réussie, puis retour à l'écran d'appel.
Future<void> showSuccessSheet(
  BuildContext context, {
  required String title,
  required String message,
}) {
  return showModalBottomSheet<void>(
    context: context,
    backgroundColor: Colors.white,
    shape: const RoundedRectangleBorder(
      borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
    ),
    builder: (context) => SafeArea(
      child: Padding(
        padding: const EdgeInsets.fromLTRB(20, 28, 20, 16),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const CircleAvatar(
              radius: 32,
              backgroundColor: ZenColors.green,
              child: Icon(Icons.check_rounded, color: Colors.white, size: 40),
            ),
            const SizedBox(height: 16),
            Text(
              title,
              textAlign: TextAlign.center,
              style: const TextStyle(fontSize: 21, fontWeight: FontWeight.w700),
            ),
            const SizedBox(height: 6),
            Text(
              message,
              textAlign: TextAlign.center,
              style: const TextStyle(fontSize: 15),
            ),
            const SizedBox(height: 22),
            PrimaryButton(
              label: 'Fermer',
              onPressed: () => Navigator.pop(context),
            ),
          ],
        ),
      ),
    ),
  );
}
