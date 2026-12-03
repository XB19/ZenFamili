import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

/** Messages éphémères (SnackBar), boîtes de dialogue et feuilles du bas.
 * Chaque ouverture renvoie une promesse résolue à la fermeture. */
interface Ui {
  showMessage: (text: string) => void;
  showSheet: <T>(render: (close: (value?: T) => void) => ReactNode) => Promise<T | undefined>;
  showDialog: <T>(render: (close: (value?: T) => void) => ReactNode) => Promise<T | undefined>;
  /** Hauteur réservée en bas de l'écran visible (barre d'onglets, bouton). */
  setMessageInset: (px: number) => void;
}

interface Overlay {
  id: number;
  kind: 'sheet' | 'dialog';
  render: (close: (value?: unknown) => void) => ReactNode;
  resolve: (value: unknown) => void;
  closing: boolean;
}

const UiContext = createContext<Ui | null>(null);
export const useUi = () => useContext(UiContext)!;

const CLOSE_MS = 220;

export function UiProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState<{ id: number; text: string } | null>(null);
  const [overlays, setOverlays] = useState<Overlay[]>([]);
  const [inset, setInset] = useState(0);
  const seq = useRef(0);
  const timer = useRef<number | undefined>(undefined);

  const showMessage = useCallback((text: string) => {
    window.clearTimeout(timer.current);
    const id = ++seq.current;
    setMessage({ id, text });
    timer.current = window.setTimeout(() => setMessage((m) => (m?.id === id ? null : m)), 4000);
  }, []);

  const close = useCallback((id: number, value: unknown) => {
    setOverlays((list) =>
      list.map((o) => {
        if (o.id !== id || o.closing) return o;
        o.resolve(value);
        return { ...o, closing: true };
      }),
    );
    window.setTimeout(() => setOverlays((list) => list.filter((o) => o.id !== id)), CLOSE_MS);
  }, []);

  const open = useCallback(
    (kind: Overlay['kind'], render: Overlay['render']) =>
      new Promise<unknown>((resolve) => {
        setOverlays((list) => [...list, { id: ++seq.current, kind, render, resolve, closing: false }]);
      }),
    [],
  );

  // Le retour arrière du navigateur ferme aussi les feuilles ouvertes.
  useEffect(() => {
    const onPop = () => setOverlays((list) => {
      list.forEach((o) => !o.closing && o.resolve(undefined));
      return [];
    });
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const ui = useMemo<Ui>(
    () => ({
      showMessage,
      showSheet: (render) => open('sheet', render as Overlay['render']) as Promise<never>,
      showDialog: (render) => open('dialog', render as Overlay['render']) as Promise<never>,
      setMessageInset: setInset,
    }),
    [showMessage, open],
  );

  return (
    <UiContext.Provider value={ui}>
      {children}
      {overlays.map((o) => {
        const dismiss = (value?: unknown) => close(o.id, value);
        return o.kind === 'sheet' ? (
          <div key={o.id} className={`scrim${o.closing ? ' closing' : ''}`} onClick={() => dismiss()}>
            <div className="sheet" role="dialog" onClick={(e) => e.stopPropagation()}>
              {o.render(dismiss)}
            </div>
          </div>
        ) : (
          <div key={o.id} className={`scrim scrim-center${o.closing ? ' closing' : ''}`} onClick={() => dismiss()}>
            <div className="dialog" role="alertdialog" onClick={(e) => e.stopPropagation()}>
              {o.render(dismiss)}
            </div>
          </div>
        );
      })}
      {message && (
        <div key={message.id} className="snackbar" role="status" style={{ bottom: inset + 12 }}>
          {message.text}
        </div>
      )}
    </UiContext.Provider>
  );
}
