import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../config.dart';
import '../data/legal_content.dart';
import '../state/app_state.dart';
import '../theme.dart';
import '../utils/links.dart';
import '../widgets/common.dart';
import 'assistance_screens.dart';
import 'certify_screen.dart';
import 'legal_screen.dart';
import 'notifications_screen.dart';
import 'orders_screen.dart';

class MoreScreen extends StatelessWidget {
  const MoreScreen({super.key});

  void _push(BuildContext context, Widget screen) =>
      Navigator.of(context)
          .push(MaterialPageRoute<void>(builder: (_) => screen));

  Future<void> _logout(BuildContext context) async {
    final confirmed = await confirmDialog(
      context,
      title: 'Déconnexion',
      message: 'Voulez-vous vous déconnecter de ZenFamili ?',
      action: 'Déconnexion',
      destructive: true,
    );
    if (!confirmed || !context.mounted) return;
    // Aucun écran de connexion ne figure dans les maquettes.
    context.read<AppState>().setTab(AppState.homeTab);
  }

  @override
  Widget build(BuildContext context) {
    final state = context.watch<AppState>();
    return Scaffold(
      backgroundColor: ZenColors.page,
      appBar: BrandBar(
        subtitle: 'Autres',
        onNotifications: () => openNotifications(context),
        onRefresh: () => showMessage(context, 'Application à jour.'),
      ),
      body: ListView(
        padding: EdgeInsets.fromLTRB(
          12,
          10,
          12,
          MediaQuery.paddingOf(context).bottom + 20,
        ),
        children: [
          _Section('Accès rapides', [
            _Row(
              icon: Icons.shopping_cart_outlined,
              label: 'Mes commandes',
              onTap: () => openAllOrders(context),
            ),
            _Row(
              icon: Icons.credit_card,
              label: 'Mes cartes',
              onTap: () => state.setTab(AppState.cardsTab),
            ),
            _Row(
              icon: Icons.local_gas_station,
              label: 'Nos stations',
              onTap: () => state.setTab(AppState.stationsTab),
            ),
          ]),
          _Section('Assistance', [
            _Row(
              icon: Icons.help_outline,
              label: 'Aide-FAQ',
              onTap: () => _push(context, const FaqScreen()),
            ),
            _Row(
              icon: Icons.videocam,
              label: 'Démo vidéo',
              onTap: () => _push(context, const VideoDemosScreen()),
            ),
            _Row(
              icon: Icons.warning_amber_rounded,
              label: 'Reclamations',
              onTap: () => _push(context, const ComplaintsScreen()),
            ),
            _Row(
              icon: Icons.contact_phone_outlined,
              label: 'Nous contacter',
              onTap: () => _push(context, const SupportScreen()),
            ),
            _Row(
              icon: Icons.chat_outlined,
              label: 'Notre Chaîne WhatsApp',
              onTap: () => openLink(
                context,
                AppConfig.whatsAppChannelUrl,
                missing: 'Lien de la chaîne WhatsApp à renseigner.',
              ),
            ),
          ]),
          _Section('Paramètres & Sécurité', [
            _Row(
              icon: Icons.verified,
              label: 'Certifier mon compte',
              onTap: () => _push(context, const CertifyScreen()),
            ),
            _CheckRow(
              icon: Icons.pin_outlined,
              label: 'Vérouillage par code Pin',
              value: state.pinLock,
              onChanged: state.setPinLock,
            ),
            _CheckRow(
              icon: Icons.fingerprint,
              label: 'Verouillage par empreinte',
              value: state.fingerprintLock,
              onChanged: state.setFingerprintLock,
            ),
          ]),
          _Section('Mentions légales', [
            _Row(
              icon: Icons.info_outline,
              label: 'A propos',
              onTap: () => _push(
                context,
                const LegalScreen(title: 'A propos', source: aboutText),
              ),
            ),
            _Row(
              icon: Icons.privacy_tip_outlined,
              label: 'Politiques de confidentialité',
              onTap: () => _push(
                context,
                const LegalScreen(
                  title: 'Politiques de confidentialité',
                  source: privacyText,
                ),
              ),
            ),
            _Row(
              icon: Icons.description_outlined,
              label: 'Conditions d\'utilisation',
              onTap: () => _push(
                context,
                const LegalScreen(
                  title: 'Conditions d\'utilisation',
                  source: termsText,
                ),
              ),
            ),
            const _VersionRow(),
          ]),
          SizedBox(
            height: 80,
            child: FilledButton.icon(
              onPressed: () => _logout(context),
              style: FilledButton.styleFrom(
                backgroundColor: ZenColors.danger,
                elevation: 2,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(32),
                ),
              ),
              icon: const Icon(Icons.arrow_right_alt),
              label: const Text(
                'Déconnexion',
                style: TextStyle(fontSize: 18, fontWeight: FontWeight.w600),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _Section extends StatelessWidget {
  const _Section(this.title, this.children);

  final String title;
  final List<Widget> children;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 26),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Padding(
            padding: const EdgeInsets.only(left: 8, bottom: 10),
            child: Text(
              title,
              style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w600),
            ),
          ),
          Material(
            color: Colors.white,
            elevation: 1.5,
            shadowColor: Colors.black38,
            clipBehavior: Clip.antiAlias,
            borderRadius: BorderRadius.circular(14),
            child: Column(children: children),
          ),
        ],
      ),
    );
  }
}

const _rowLabelStyle = TextStyle(
  fontSize: 16.5,
  fontWeight: FontWeight.w700,
  color: ZenColors.blue,
);

class _Row extends StatelessWidget {
  const _Row({required this.icon, required this.label, required this.onTap});

  final IconData icon;
  final String label;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return ListTile(
      onTap: onTap,
      leading: Icon(icon, color: ZenColors.blue, size: 26),
      minLeadingWidth: 26,
      title: Text(label, style: _rowLabelStyle),
      trailing: const Icon(
        Icons.chevron_right,
        color: ZenColors.grey,
        size: 30,
      ),
    );
  }
}

class _CheckRow extends StatelessWidget {
  const _CheckRow({
    required this.icon,
    required this.label,
    required this.value,
    required this.onChanged,
  });

  final IconData icon;
  final String label;
  final bool value;
  final ValueChanged<bool> onChanged;

  @override
  Widget build(BuildContext context) {
    return CheckboxListTile(
      value: value,
      onChanged: (v) => onChanged(v ?? false),
      activeColor: ZenColors.blue,
      secondary: Icon(icon, color: ZenColors.blue, size: 26),
      title: Text(label, style: _rowLabelStyle),
    );
  }
}

class _VersionRow extends StatelessWidget {
  const _VersionRow();

  @override
  Widget build(BuildContext context) {
    return const ListTile(
      leading: Icon(Icons.phone_android, color: ZenColors.blue, size: 26),
      minLeadingWidth: 26,
      title: Text('Version', style: _rowLabelStyle),
      trailing: Text(
        AppConfig.appVersion,
        style: TextStyle(fontWeight: FontWeight.w600, color: ZenColors.blue),
      ),
    );
  }
}
