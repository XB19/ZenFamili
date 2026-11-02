import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';

import 'screens/shell.dart';
import 'state/app_state.dart';
import 'theme.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  SystemChrome.setPreferredOrientations([DeviceOrientation.portraitUp]);
  runApp(const ZenFamiliApp());
}

class ZenFamiliApp extends StatelessWidget {
  const ZenFamiliApp({super.key, this.home = const Shell()});

  final Widget home;

  @override
  Widget build(BuildContext context) {
    return ChangeNotifierProvider(
      create: (_) => AppState(),
      child: MaterialApp(
        title: 'ZenFamili',
        debugShowCheckedModeBanner: false,
        theme: buildZenTheme(),
        home: home,
      ),
    );
  }
}
