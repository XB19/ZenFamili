import type { useUi } from '../ui';

/** Ouvre `url` dans l'application adaptée. Affiche `missing` tant que l'adresse
 * n'est pas renseignée dans `AppConfig`. */
export function openLink(ui: ReturnType<typeof useUi>, url: string, missing: string) {
  if (url === '' || url === 'tel:' || url === 'https://wa.me/') {
    ui.showMessage(missing);
    return;
  }
  if (url.startsWith('tel:')) {
    window.location.href = url;
    return;
  }
  const opened = window.open(url, '_blank', 'noopener');
  if (!opened) ui.showMessage("Impossible d'ouvrir ce lien.");
}
