/** `1208` -> `1 208`, avec une espace insécable pour éviter les retours à la ligne. */
export function money(value: number): string {
  const digits = Math.abs(value).toString();
  let out = value < 0 ? '-' : '';
  for (let i = 0; i < digits.length; i++) {
    if (i > 0 && (digits.length - i) % 3 === 0) out += '\u00A0';
    out += digits[i];
  }
  return out;
}

/** `01000111000000001234` -> `0100 0111 0000 0000 1234`. */
export function spacedCardNumber(number: string): string {
  let out = '';
  for (let i = 0; i < number.length; i++) {
    if (i > 0 && i % 4 === 0) out += ' ';
    out += number[i];
  }
  return out;
}

const two = (v: number) => v.toString().padStart(2, '0');

export const dateTimeLabel = (d: Date) =>
  `${two(d.getDate())}-${two(d.getMonth() + 1)}-${d.getFullYear()} ${two(d.getHours())}:${two(d.getMinutes())}`;

const months = [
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

export const monthLabel = (d: Date) => `${months[d.getMonth()]} ${d.getFullYear()}`;

/** Équivalent de `int.tryParse` de Dart : `null` si le texte n'est pas un entier. */
export function tryParseInt(text: string): number | null {
  return /^[+-]?\d+$/.test(text.trim()) ? parseInt(text, 10) : null;
}
