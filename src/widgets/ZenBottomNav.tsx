import type { ComponentType } from 'react';

export interface ZenNavItem {
  label: string;
  icon: ComponentType<{ size?: number; color?: string }>;
  /** Icône pleine de l'onglet actif. */
  activeIcon?: ComponentType<{ size?: number; color?: string }>;
}

const BAR_HEIGHT = 70;

/** Hauteur totale réservée sous le contenu des onglets. */
export const NAV_INSET = BAR_HEIGHT;

/** Barre d'onglets ancrée en bas : icône + nom pour chaque onglet, l'onglet du
 * milieu (Accueil) en rond bleu surélevé. */
export function ZenBottomNav(props: { items: ZenNavItem[]; index: number; onSelected: (i: number) => void }) {
  const { items, index, onSelected } = props;
  const middle = Math.floor(items.length / 2);
  return (
    <nav className="bottom-nav" aria-label="Navigation principale">
      {items.map((item, i) => {
        const selected = i === index;
        const center = i === middle;
        const Icon = (selected && item.activeIcon) || item.icon;
        return (
          <button
            key={item.label}
            type="button"
            className={`nav-button${selected ? ' active' : ''}${center ? ' center' : ''}`}
            aria-label={item.label}
            aria-current={selected ? 'page' : undefined}
            onClick={() => onSelected(i)}
          >
            <span className="nav-icon">
              <Icon size={center ? 27 : 23} />
            </span>
            <span className="nav-label">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
