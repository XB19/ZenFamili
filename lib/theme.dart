import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart';

/// Couleurs relevées sur les maquettes et le logo ZENER.
abstract final class ZenColors {
  static const blue = Color(0xFF0E72BE);
  static const green = Color(0xFF8BC63A);
  static const tint = Color(0xFFE6F0F9);
  static const navBar = Color(0xFFE2ECF5);
  static const menuTile = Color(0xFFEDF1F8);
  static const productCard = Color(0xFFF0F0F0);
  static const page = Color(0xFFFAFAFA);
  static const lilacPage = Color(0xFFFEFAFE);
  static const grey = Color(0xFF9E9E9E);
  static const ink = Color(0xFF1C1C1E);
  static const inkSoft = Color(0xFF4A4A4A);
  static const danger = Color(0xFFC55152);
  static const dangerTint = Color(0xFFFBF0F0);
  static const success = Color(0xFF3B9142);
  static const successTint = Color(0xFFE9F3EB);
  static const slate = Color(0xFF3E4450);
  static const cardNavy = Color(0xFF091784);
  static const cardDeep = Color(0xFF00085B);
  static const cardGreen = Color(0xFF4E7228);
}

ThemeData buildZenTheme() {
  final scheme = ColorScheme.fromSeed(
    seedColor: ZenColors.blue,
    primary: ZenColors.blue,
    secondary: ZenColors.green,
    surface: Colors.white,
    surfaceTint: Colors.transparent,
  );
  return ThemeData(
    useMaterial3: true,
    colorScheme: scheme,
    fontFamily: 'Urbanist',
    scaffoldBackgroundColor: Colors.white,
    actionIconTheme: ActionIconThemeData(
      backButtonIconBuilder: (_) => const Icon(Icons.arrow_back, size: 28),
    ),
    appBarTheme: AppBarTheme(
      // La barre se teinte en bleu pâle dès que le contenu défile dessous.
      backgroundColor: WidgetStateColor.resolveWith(
        (states) => states.contains(WidgetState.scrolledUnder)
            ? ZenColors.tint
            : Colors.white,
      ),
      foregroundColor: ZenColors.ink,
      elevation: 0,
      scrolledUnderElevation: 0,
      centerTitle: true,
      titleTextStyle: const TextStyle(
        fontFamily: 'Urbanist',
        fontSize: 21,
        fontWeight: FontWeight.w500,
        color: ZenColors.ink,
      ),
    ),
    snackBarTheme: const SnackBarThemeData(behavior: SnackBarBehavior.floating),
    dividerTheme: const DividerThemeData(
      color: Color(0xFFDDE3DD),
      thickness: 1,
    ),
    pageTransitionsTheme: const PageTransitionsTheme(
      builders: {
        TargetPlatform.android: CupertinoPageTransitionsBuilder(),
        TargetPlatform.iOS: CupertinoPageTransitionsBuilder(),
      },
    ),
  );
}
