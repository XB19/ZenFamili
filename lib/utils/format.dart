/// `1208` -> `1 208`, avec une espace insécable pour éviter les retours à la ligne.
String money(int value) {
  final digits = value.abs().toString();
  final out = StringBuffer(value < 0 ? '-' : '');
  for (var i = 0; i < digits.length; i++) {
    if (i > 0 && (digits.length - i) % 3 == 0) out.write(' ');
    out.write(digits[i]);
  }
  return out.toString();
}

/// `01000111000000001234` -> `0100 0111 0000 0000 1234`.
String spacedCardNumber(String number) {
  final out = StringBuffer();
  for (var i = 0; i < number.length; i++) {
    if (i > 0 && i % 4 == 0) out.write(' ');
    out.write(number[i]);
  }
  return out.toString();
}

String _two(int v) => v.toString().padLeft(2, '0');

String dateTimeLabel(DateTime d) =>
    '${_two(d.day)}-${_two(d.month)}-${d.year} ${_two(d.hour)}:${_two(d.minute)}';

const _months = [
  'Janvier',
  'Février',
  'Mars',
  'Avril',
  'Mai',
  'Juin',
  'Juillet',
  'Août',
  'Septembre',
  'Octobre',
  'Novembre',
  'Décembre',
];

String monthLabel(DateTime d) => '${_months[d.month - 1]} ${d.year}';
