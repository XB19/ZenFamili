# ZenFamili

Application mobile Flutter du groupe ZENER (front uniquement, Android et iOS).

## Lancer

    flutter pub get
    flutter run

## Organisation

- `lib/screens/` : écrans
- `lib/widgets/` : composants partagés (ZenCard, barre de navigation, champs)
- `lib/state/app_state.dart` : état en mémoire, simule le serveur
- `lib/data/mock_data.dart` : données de démonstration, à remplacer par l'API
- `lib/data/legal_content.dart` : À propos, CGU, confidentialité
- `lib/config.dart` : numéros de support et lien WhatsApp à renseigner
- `lib/theme.dart` : couleurs ZENER et thème
