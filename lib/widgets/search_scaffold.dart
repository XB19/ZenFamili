import 'package:flutter/material.dart';

/// Page avec une loupe dans la barre de titre : le corps reçoit le texte
/// recherché, en minuscules.
class SearchScaffold extends StatefulWidget {
  const SearchScaffold({
    super.key,
    required this.title,
    required this.builder,
    this.subtitle,
    this.backgroundColor,
    this.floatingActionButton,
  });

  final String title;
  final String? subtitle;
  final Color? backgroundColor;
  final Widget? floatingActionButton;
  final Widget Function(BuildContext context, String query) builder;

  @override
  State<SearchScaffold> createState() => _SearchScaffoldState();
}

class _SearchScaffoldState extends State<SearchScaffold> {
  bool _searching = false;
  String _query = '';

  @override
  Widget build(BuildContext context) {
    final subtitle = widget.subtitle;
    return Scaffold(
      backgroundColor: widget.backgroundColor,
      floatingActionButton: widget.floatingActionButton,
      appBar: AppBar(
        title: _searching
            ? TextField(
                autofocus: true,
                onChanged: (v) =>
                    setState(() => _query = v.trim().toLowerCase()),
                decoration: const InputDecoration(
                  hintText: 'Rechercher…',
                  border: InputBorder.none,
                ),
              )
            : Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(widget.title),
                  if (subtitle != null)
                    Text(
                      subtitle,
                      style: const TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                ],
              ),
        actions: [
          IconButton(
            tooltip: _searching ? 'Fermer la recherche' : 'Rechercher',
            onPressed: () => setState(() {
              _searching = !_searching;
              _query = '';
            }),
            icon: Icon(_searching ? Icons.close : Icons.search, size: 28),
          ),
          const SizedBox(width: 4),
        ],
      ),
      body: widget.builder(context, _query),
    );
  }
}
