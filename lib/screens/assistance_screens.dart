import 'package:file_picker/file_picker.dart';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../config.dart';
import '../data/mock_data.dart';
import '../models.dart';
import '../state/app_state.dart';
import '../theme.dart';
import '../utils/format.dart';
import '../utils/links.dart';
import '../widgets/common.dart';
import '../widgets/search_scaffold.dart';

class FaqScreen extends StatelessWidget {
  const FaqScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Aide-FAQ')),
      body: ListView(
        padding: const EdgeInsets.all(14),
        children: [
          Material(
            color: Colors.white,
            clipBehavior: Clip.antiAlias,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(14),
              side: const BorderSide(color: ZenColors.blue),
            ),
            child: const ExpansionTile(
              shape: Border(),
              expandedCrossAxisAlignment: CrossAxisAlignment.start,
              childrenPadding: EdgeInsets.fromLTRB(16, 0, 16, 16),
              title: Text(
                '1. Recharge ZenCard',
                style: TextStyle(
                  fontSize: 18,
                  fontWeight: FontWeight.w700,
                  color: ZenColors.blue,
                ),
              ),
              subtitle: Text(
                'Comment recharger votre ZenCard dans ZenFamili',
                style: TextStyle(fontSize: 16, fontWeight: FontWeight.w500),
              ),
              children: [
                Text(
                  '1. Ouvrez votre carte depuis l\'onglet Cartes.\n'
                  '2. Choisissez « Recharger la ZenCard ».\n'
                  '3. Vérifiez le moyen de paiement.\n'
                  '4. Saisissez ou sélectionnez un montant, puis validez.',
                  style: TextStyle(fontSize: 15, height: 1.45),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class VideoDemosScreen extends StatelessWidget {
  const VideoDemosScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Démos vidéo')),
      body: const EmptyMessage('Aucune vidéo disponible.'),
    );
  }
}

class SupportScreen extends StatelessWidget {
  const SupportScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Support')),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(24, 60, 24, 24),
        children: [
          const Icon(Icons.support_agent, size: 110, color: ZenColors.blue),
          const SizedBox(height: 28),
          const Text(
            'Bonjour, comment puis-je t\'aider ?',
            textAlign: TextAlign.center,
            style: TextStyle(fontSize: 21, fontWeight: FontWeight.w600),
          ),
          const SizedBox(height: 44),
          _SupportTile(
            icon: Icons.support_agent,
            label: 'Appelez-nous directement',
            onTap: () => openLink(
              context,
              'tel:${AppConfig.supportPhone}',
              missing: 'Numéro du support à renseigner.',
            ),
          ),
          const SizedBox(height: 14),
          _SupportTile(
            icon: Icons.chat_outlined,
            label: 'Contactez-nous sur WhatsApp',
            onTap: () => openLink(
              context,
              'https://wa.me/${AppConfig.supportWhatsApp}',
              missing: 'Numéro WhatsApp à renseigner.',
            ),
          ),
        ],
      ),
    );
  }
}

class _SupportTile extends StatelessWidget {
  const _SupportTile({
    required this.icon,
    required this.label,
    required this.onTap,
  });

  final IconData icon;
  final String label;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: const Color(0xFFFEFAFE),
      elevation: 2,
      shadowColor: Colors.black38,
      borderRadius: BorderRadius.circular(14),
      child: ListTile(
        onTap: onTap,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
        leading: Icon(icon, color: ZenColors.blue, size: 30),
        title: Text(
          label,
          style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w500),
        ),
        trailing: const Icon(Icons.chevron_right),
      ),
    );
  }
}

class ComplaintsScreen extends StatelessWidget {
  const ComplaintsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final complaints = context.watch<AppState>().complaints;
    return SearchScaffold(
      title: 'Mes Réclamations',
      backgroundColor: ZenColors.lilacPage,
      floatingActionButton: ZenFab(
        icon: Icons.report_gmailerrorred,
        label: 'Nouvelle reclamation',
        onPressed: () => Navigator.of(context).push(
          MaterialPageRoute<void>(builder: (_) => const NewComplaintScreen()),
        ),
      ),
      builder: (context, query) {
        final items = complaints
            .where(
              (c) =>
                  c.subject.toLowerCase().contains(query) ||
                  c.description.toLowerCase().contains(query),
            )
            .toList();
        if (items.isEmpty) {
          return const EmptyMessage('Aucune réclamation trouvée.');
        }
        return ListView.separated(
          padding: const EdgeInsets.fromLTRB(12, 12, 12, 96),
          itemCount: items.length,
          separatorBuilder: (_, _) => const SizedBox(height: 10),
          itemBuilder: (context, i) {
            final complaint = items[i];
            return OutlinedPanel(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    complaint.subject,
                    style: const TextStyle(
                      fontSize: 17,
                      fontWeight: FontWeight.w700,
                      color: ZenColors.blue,
                    ),
                  ),
                  const SizedBox(height: 4),
                  Text(complaint.description),
                  const SizedBox(height: 6),
                  Text(
                    dateTimeLabel(complaint.date),
                    style: const TextStyle(fontSize: 13, color: ZenColors.grey),
                  ),
                ],
              ),
            );
          },
        );
      },
    );
  }
}

class NewComplaintScreen extends StatefulWidget {
  const NewComplaintScreen({super.key});

  @override
  State<NewComplaintScreen> createState() => _NewComplaintScreenState();
}

class _NewComplaintScreenState extends State<NewComplaintScreen> {
  final _formKey = GlobalKey<FormState>();
  final _description = TextEditingController();
  String? _subject;
  List<String> _files = [];

  @override
  void dispose() {
    _description.dispose();
    super.dispose();
  }

  Future<void> _pickFiles() async {
    final files = await FilePicker.pickFiles(
      type: FileType.custom,
      allowedExtensions: const ['jpg', 'jpeg', 'png', 'pdf'],
    );
    if (files.isEmpty || !mounted) return;
    setState(() => _files = [for (final file in files) file.name]);
  }

  void _submit() {
    if (!_formKey.currentState!.validate()) return;
    context.read<AppState>().addComplaint(
      Complaint(
        subject: _subject!,
        description: _description.text.trim(),
        date: DateTime.now(),
        attachments: _files,
      ),
    );
    Navigator.pop(context);
    showMessage(context, 'Votre réclamation a été envoyée.');
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Reclamations')),
      body: Form(
        key: _formKey,
        child: ListView(
          padding: const EdgeInsets.fromLTRB(16, 8, 16, 16),
          children: [
            const Icon(Icons.support_agent, size: 90, color: ZenColors.blue),
            const SizedBox(height: 12),
            const Text(
              'Laissez-nous un message!',
              textAlign: TextAlign.center,
              style: TextStyle(fontSize: 27, fontWeight: FontWeight.w700),
            ),
            const Text(
              'Nous vous reviendrons dans les plus brefs délais.',
              textAlign: TextAlign.center,
              style: TextStyle(fontSize: 15, fontWeight: FontWeight.w500),
            ),
            const SizedBox(height: 30),
            DropdownButtonFormField<String>(
              initialValue: _subject,
              isExpanded: true,
              hint: const Text('Selectionner votre sujet'),
              decoration: zenInputDecoration(label: 'Selectionner votre sujet'),
              items: [
                for (final subject in MockData.complaintSubjects)
                  DropdownMenuItem(value: subject, child: Text(subject)),
              ],
              onChanged: (v) => setState(() => _subject = v),
              validator: (v) => v == null ? 'Choisissez un sujet' : null,
            ),
            const SizedBox(height: 14),
            ZenField(
              controller: _description,
              hint: 'Description',
              icon: Icons.abc,
              maxLines: 5,
              validator: (v) =>
                  (v ?? '').trim().isEmpty ? 'Décrivez votre problème' : null,
            ),
            const SizedBox(height: 14),
            Material(
              color: ZenColors.tint,
              borderRadius: BorderRadius.circular(16),
              clipBehavior: Clip.antiAlias,
              child: InkWell(
                onTap: _pickFiles,
                child: Container(
                  padding: const EdgeInsets.all(20),
                  decoration: const BoxDecoration(
                    border: Border(
                      bottom: BorderSide(color: ZenColors.blue, width: 2),
                    ),
                  ),
                  child: Row(
                    children: [
                      const Icon(Icons.upload_file, color: ZenColors.blue),
                      const SizedBox(width: 14),
                      Expanded(
                        child: Text(
                          _files.isEmpty
                              ? 'Ajouter des fichiers (images, PDF)'
                              : _files.join(', '),
                          style: const TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.w600,
                            color: ZenColors.blue,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
      bottomNavigationBar: BottomAction(label: 'Envoyer', onPressed: _submit),
    );
  }
}
