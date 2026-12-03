import type { ComponentType } from 'react';

export interface ZenNavItem {
  label: string;
  icon: ComponentType<{ size?: number; color?: string }>;
  /** Icône pleine de l'onglet actif. */
  activeIcon?: ComponentType<{ size?: number; color?: string }>;
}

const BAR_HEIGHT = 68;
const MARGIN = 12;

/** Hauteur totale réservée sous le contenu des onglets. */
export const NAV_INSET = BAR_HEIGHT + MARGIN * 2;

/** Barre d'onglets flottante : des ronds, l'onglet actif s'élargit en pilule bleue
 * qui montre son nom. */
export function ZenBottomNav(props: { items: ZenNavItem[]; index: number; onSelected: (i: number) => void }) {
  const { items, index, onSelected } = props;
  return (
    <nav className="bottom-nav" aria-label="Navigation principale">
      {items.map((item, i) => {
        const selected = i === index;
        const Icon = (selected && item.activeIcon) || item.icon;
        return (
          <button
            key={item.label}
            type="button"
            className={`nav-button${selected ? ' active' : ''}`}
            aria-label={item.label}
            aria-current={selected ? 'page' : undefined}
            onClick={() => onSelected(i)}
          >
            <Icon size={23} />
            <span className="nav-label">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
