import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

/** Pile d'écrans, équivalent du `Navigator` Flutter : chaque écran poussé reste
 * monté sous le suivant et garde son état. Le bouton retour du navigateur
 * dépile l'écran du dessus. */
interface Nav {
  push: (screen: ReactNode) => void;
  pop: () => void;
  /** Revient à l'écran racine (`popUntil((route) => route.isFirst)`). */
  popToRoot: () => void;
  /** Dépile `count` écrans d'un coup. */
  popN: (count: number) => void;
  /** Revient à la racine puis ouvre `screen` (fin d'un parcours de commande). */
  popToRootAndPush: (screen: ReactNode) => void;
}

interface Entry {
  key: number;
  screen: ReactNode;
  leaving: boolean;
}

const NavContext = createContext<Nav | null>(null);
const LayerContext = createContext({ isTop: true });

export const useNav = () => useContext(NavContext)!;
export const useLayer = () => useContext(LayerContext);

const EXIT_MS = 260;

export function NavigatorProvider({ root }: { root: ReactNode }) {
  const [stack, setStack] = useState<Entry[]>([]);
  const depth = useRef(0);
  const seq = useRef(0);
  const pending = useRef<ReactNode | null>(null);

  useEffect(() => {
    // Après un rechargement, l'historique peut garder des écrans disparus.
    window.history.replaceState({ depth: 0 }, '');
    const onPop = (e: PopStateEvent) => {
      const target = Math.min((e.state as { depth?: number } | null)?.depth ?? 0, depth.current);
      depth.current = target;
      setStack((s) => s.map((entry, i) => (i >= target ? { ...entry, leaving: true } : entry)));
      window.setTimeout(() => setStack((s) => s.filter((entry) => !entry.leaving)), EXIT_MS);
      if (target === 0 && pending.current != null) {
        const screen = pending.current;
        pending.current = null;
        pushRef.current(screen);
      }
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const push = useCallback((screen: ReactNode) => {
    depth.current += 1;
    window.history.pushState({ depth: depth.current }, '');
    setStack((s) => [...s, { key: ++seq.current, screen, leaving: false }]);
  }, []);

  const pushRef = useRef(push);
  pushRef.current = push;

  const pop = useCallback(() => {
    if (depth.current > 0) window.history.back();
  }, []);

  const popToRoot = useCallback(() => {
    if (depth.current > 0) window.history.go(-depth.current);
  }, []);

  const popN = useCallback((count: number) => {
    const n = Math.min(count, depth.current);
    if (n > 0) window.history.go(-n);
  }, []);

  const popToRootAndPush = useCallback(
    (screen: ReactNode) => {
      if (depth.current === 0) {
        push(screen);
        return;
      }
      pending.current = screen;
      window.history.go(-depth.current);
    },
    [push],
  );

  const nav = useMemo(() => ({ push, pop, popToRoot, popN, popToRootAndPush }), [push, pop, popToRoot, popN, popToRootAndPush]);
  const visible = stack.filter((e) => !e.leaving);
  const topKey = visible.length ? visible[visible.length - 1].key : 0;

  return (
    <NavContext.Provider value={nav}>
      <Layer isTop={topKey === 0}>{root}</Layer>
      {stack.map((entry) => (
        <Layer key={entry.key} isTop={entry.key === topKey} pushed leaving={entry.leaving}>
          {entry.screen}
        </Layer>
      ))}
    </NavContext.Provider>
  );
}

function Layer(props: { isTop: boolean; pushed?: boolean; leaving?: boolean; children: ReactNode }) {
  const { isTop, pushed, leaving, children } = props;
  const value = useMemo(() => ({ isTop }), [isTop]);
  const className = ['layer', pushed && 'layer-pushed', leaving && 'layer-leaving'].filter(Boolean).join(' ');
  return (
    <LayerContext.Provider value={value}>
      <div className={className} inert={!isTop} aria-hidden={!isTop}>
        {children}
      </div>
    </LayerContext.Provider>
  );
}
