import 'package:flutter/widgets.dart';
import 'package:url_launcher/url_launcher.dart';

import '../widgets/common.dart';

/// Ouvre [url] dans l'application adaptée. Affiche [missing] tant que l'adresse
/// n'est pas renseignée dans `AppConfig`.
Future<void> openLink(
  BuildContext context,
  String url, {
  required String missing,
}) async {
  if (url.isEmpty || url == 'tel:' || url == 'https://wa.me/') {
    showMessage(context, missing);
    return;
  }
  final opened = await launchUrl(
    Uri.parse(url),
    mode: LaunchMode.externalApplication,
  );
  if (!opened && context.mounted) {
    showMessage(context, 'Impossible d\'ouvrir ce lien.');
  }
}
