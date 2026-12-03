import { useSyncExternalStore } from 'react';

import type { useUi } from '../ui';

const subscribe = (listener: () => void) => {
  window.addEventListener('online', listener);
  window.addEventListener('offline', listener);
  return () => {
    window.removeEventListener('online', listener);
    window.removeEventListener('offline', listener);
  };
};

/** `false` quand le téléphone n'a plus de connexion. */
export const useOnline = () => useSyncExternalStore(subscribe, () => navigator.onLine);

export const OFFLINE_MESSAGE = 'Pas de connexion : paiements, commandes et scan sont indisponibles.';

/** Bloque les paiements, commandes et scans hors connexion. */
export function ensureOnline(ui: ReturnType<typeof useUi>): boolean {
  if (navigator.onLine) return true;
  ui.showMessage(OFFLINE_MESSAGE);
  return false;
}
