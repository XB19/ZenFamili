import {
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from 'react';
import { MdCheck, MdChevronRight, MdHighlightOff, MdOutlineVisibility, MdOutlineVisibilityOff } from 'react-icons/md';

import { softShadow, ZenColors } from '../theme';
import type { useUi } from '../ui';

type Ui = ReturnType<typeof useUi>;

/** Taille d'un élément, mise à jour quand il change de dimensions. */
export function useSize<T extends HTMLElement>(): [RefObject<T | null>, { width: number; height: number }] {
  const ref = useRef<T>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => setSize({ width: el.clientWidth, height: el.clientHeight });
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, size];
}

/** Équivalent de `AspectRatio` + `FittedBox` : dessine un contenu de taille fixe
 * puis l'adapte à la largeur disponible. */
export function Fitted(props: { width: number; height: number; children: ReactNode; style?: CSSProperties }) {
  const [ref, size] = useSize<HTMLDivElement>();
  const scale = size.width / props.width;
  return (
    <div
      ref={ref}
      style={{ position: 'relative', width: '100%', height: (size.width * props.height) / props.width, overflow: 'hidden', ...props.style }}
    >
      <div
        style={{ position: 'absolute', left: 0, top: 0, width: props.width, height: props.height, transform: `scale(${scale})`, transformOrigin: '0 0' }}
      >
        {props.children}
      </div>
    </div>
  );
}

/** Équivalent de `FittedBox(fit: BoxFit.scaleDown)` : réduit le texte qui déborde. */
export function ScaleDown(props: { children: ReactNode; align?: 'left' | 'right' | 'center'; style?: CSSProperties }) {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLSpanElement>(null);
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const o = outer.current;
    const i = inner.current;
    if (!o || !i) return;
    const update = () => {
      const available = o.clientWidth;
      const needed = i.offsetWidth;
      setScale(available > 0 && needed > available ? available / needed : 1);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(o);
    observer.observe(i);
    return () => observer.disconnect();
  }, []);
  const align = props.align ?? 'left';
  return (
    <div
      ref={outer}
      style={{
        width: '100%',
        overflow: 'hidden',
        display: 'flex',
        justifyContent: align === 'right' ? 'flex-end' : align === 'center' ? 'center' : 'flex-start',
        ...props.style,
      }}
    >
      <span
        ref={inner}
        style={{
          flexShrink: 0,
          whiteSpace: 'nowrap',
          transform: `scale(${scale})`,
          transformOrigin: align === 'right' ? 'right center' : align === 'center' ? 'center' : 'left center',
        }}
      >
        {props.children}
      </span>
    </div>
  );
}

export function IconButton(props: {
  label: string;
  onClick?: () => void;
  children: ReactNode;
  color?: string;
  style?: CSSProperties;
}) {
  return (
    <button
      type="button"
      className="icon-button"
      title={props.label}
      aria-label={props.label}
      onClick={props.onClick}
      style={{ color: props.color, ...props.style }}
    >
      {props.children}
    </button>
  );
}

/** Bouton rond cerclé (retour, notifications, QR). `glass` : sur fond sombre. */
export function RoundButton(props: {
  label: string;
  onClick?: () => void;
  children: ReactNode;
  glass?: boolean;
  style?: CSSProperties;
}) {
  return (
    <button
      type="button"
      className={`round-button${props.glass ? ' glass' : ''}`}
      title={props.label}
      aria-label={props.label}
      onClick={props.onClick}
      style={props.style}
    >
      {props.children}
    </button>
  );
}

/** Interrupteur (case à cocher affichée comme un curseur). */
export function Switch({ on }: { on: boolean }) {
  return <span className={`switch${on ? ' on' : ''}`} aria-hidden />;
}

/** Initiales dans un rond (pas de photo de profil dans l'API). */
export function Avatar(props: { name: string; size?: number; light?: boolean }) {
  const size = props.size ?? 48;
  const initials = props.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('');
  return (
    <span
      aria-hidden
      style={{
        width: size,
        height: size,
        flexShrink: 0,
        borderRadius: '50%',
        background: props.light ? '#fff' : `linear-gradient(135deg, ${ZenColors.blue}, ${ZenColors.green})`,
        color: props.light ? ZenColors.blue : '#fff',
        border: props.light ? '2px solid rgba(255,255,255,.6)' : undefined,
        fontSize: size * 0.38,
        fontWeight: 800,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {initials || '?'}
    </span>
  );
}

/** Titre de section avec un lien « Voir tout » facultatif. */
export function SectionHead(props: { title: ReactNode; action?: string; onAction?: () => void; style?: CSSProperties }) {
  return (
    <div className="section-head" style={props.style}>
      <h2>{props.title}</h2>
      {props.action && props.onAction && (
        <button type="button" className="see-all" onClick={props.onAction}>
          {props.action}
          <MdChevronRight size={20} />
        </button>
      )}
    </div>
  );
}

/** Carte blanche à coins arrondis, fine bordure et ombre douce. */
export function Card(props: { children: ReactNode; style?: CSSProperties; padding?: CSSProperties['padding'] }) {
  return (
    <div className="card" style={{ padding: props.padding ?? 16, ...props.style }}>
      {props.children}
    </div>
  );
}

export function BrandName({ size = 22 }: { size?: number }) {
  return (
    <span style={{ fontSize: size, fontWeight: 700, lineHeight: 1.1 }}>
      <span style={{ color: ZenColors.blue }}>Zen</span>
      <span style={{ color: ZenColors.green }}>Famili</span>
    </span>
  );
}

export function PrimaryButton(props: { label: string; onClick?: () => void }) {
  return (
    <button type="button" className="primary-button" disabled={!props.onClick} onClick={props.onClick}>
      {props.label}
    </button>
  );
}

/** Bouton principal épinglé en bas d'écran. */
export function BottomAction(props: { label: string; onClick?: () => void }) {
  return (
    <div className="bottom-action">
      <PrimaryButton label={props.label} onClick={props.onClick} />
    </div>
  );
}

/** Bouton compact « Modifier ». */
export function PillButton(props: { label: string; onClick: () => void; color?: string }) {
  return (
    <button
      type="button"
      className="pill-button"
      style={{ background: props.color ?? ZenColors.blue }}
      onClick={props.onClick}
    >
      {props.label}
    </button>
  );
}

/** Bouton flottant étendu (« Ajouter une carte », « Nouvelle réclamation »). */
export function ZenFab(props: { icon: ReactNode; label: string; onClick: () => void }) {
  return (
    <button type="button" className="zen-fab" onClick={props.onClick}>
      {props.icon}
      <span>{props.label}</span>
    </button>
  );
}

/** Champ à fond bleu pâle et trait inférieur, utilisé dans tous les formulaires. */
export function ZenField(props: {
  hint: string;
  value: string;
  onChange: (value: string) => void;
  icon?: ReactNode;
  inputMode?: 'text' | 'numeric' | 'tel';
  /** Ne garde que les chiffres, comme `FilteringTextInputFormatter.digitsOnly`. */
  digitsOnly?: boolean;
  maxLength?: number;
  maxLines?: number;
  onClear?: () => void;
  error?: string | null;
  textStyle?: CSSProperties;
  autoFocus?: boolean;
  /** Mot de passe ou code : masqué, avec un bouton pour l'afficher. */
  secret?: boolean;
  autoComplete?: string;
  trailing?: ReactNode;
}) {
  const { hint, value, icon, maxLines = 1, onClear, error } = props;
  const [shown, setShown] = useState(false);
  const change = (raw: string) => {
    let next = props.digitsOnly ? raw.replace(/\D/g, '') : raw;
    if (props.maxLength) next = next.slice(0, props.maxLength);
    props.onChange(next);
  };
  const common = {
    className: 'zen-field-input',
    placeholder: hint,
    'aria-label': hint,
    value,
    inputMode: props.digitsOnly ? ('numeric' as const) : props.inputMode,
    style: props.textStyle,
    autoFocus: props.autoFocus,
    autoComplete: props.autoComplete,
  };
  const type = props.secret && !shown ? 'password' : props.inputMode === 'tel' ? 'tel' : 'text';
  return (
    <div>
      <div className={`zen-field${error ? ' has-error' : ''}`}>
        {icon && <span className="zen-field-icon">{icon}</span>}
        {maxLines > 1 ? (
          <textarea {...common} rows={maxLines} onChange={(e) => change(e.target.value)} />
        ) : (
          <input {...common} type={type} onChange={(e) => change(e.target.value)} />
        )}
        {props.secret && (
          <IconButton label={shown ? 'Masquer' : 'Afficher'} color={ZenColors.blue} onClick={() => setShown(!shown)}>
            {shown ? <MdOutlineVisibilityOff size={22} /> : <MdOutlineVisibility size={22} />}
          </IconButton>
        )}
        {props.trailing}
        {onClear && (
          <IconButton label="Effacer" color={ZenColors.blue} onClick={onClear}>
            <MdHighlightOff size={24} />
          </IconButton>
        )}
      </div>
      {error && <div className="field-error">{error}</div>}
    </div>
  );
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return <div style={{ fontSize: 18, fontWeight: 700, color: ZenColors.ink }}>{children}</div>;
}

/** Carte blanche bordée (paiement, FAQ, type de carburant…). */
export function OutlinedPanel(props: { children: ReactNode; padding?: CSSProperties['padding']; color?: string; style?: CSSProperties }) {
  return (
    <div
      style={{
        background: props.color ?? '#fff',
        border: `1px solid ${ZenColors.line}`,
        boxShadow: softShadow,
        borderRadius: 18,
        overflow: 'hidden',
        padding: props.padding ?? 14,
        ...props.style,
      }}
    >
      {props.children}
    </div>
  );
}

export function EmptyMessage({ children }: { children: ReactNode }) {
  return (
    <div className="empty-message">
      <div style={{ padding: 24, textAlign: 'center', fontSize: 16, fontWeight: 500, color: ZenColors.muted }}>{children}</div>
    </div>
  );
}

/** Case à cocher Material 3. */
export function Checkbox({ checked }: { checked: boolean }) {
  return (
    <span className={`checkbox${checked ? ' checked' : ''}`} aria-hidden>
      {checked && <MdCheck size={16} />}
    </span>
  );
}

export function Divider(props: { color?: string; style?: CSSProperties }) {
  return <div style={{ height: 1, background: props.color ?? ZenColors.divider, ...props.style }} />;
}

export function confirmDialog(
  ui: Ui,
  opts: { title: string; message: string; action: string; destructive?: boolean },
): Promise<boolean> {
  return ui
    .showDialog<boolean>((close) => (
      <>
        <h2 className="dialog-title">{opts.title}</h2>
        <div className="dialog-content">{opts.message}</div>
        <div className="dialog-actions">
          <button type="button" className="text-button" onClick={() => close(false)}>
            Annuler
          </button>
          <button
            type="button"
            className="text-button"
            style={{ color: opts.destructive ? ZenColors.danger : ZenColors.blue }}
            onClick={() => close(true)}
          >
            {opts.action}
          </button>
        </div>
      </>
    ))
    .then((v) => v ?? false);
}

/** Confirmation après une opération réussie, puis retour à l'écran d'appel. */
export function showSuccessSheet(ui: Ui, opts: { title: string; message: string }): Promise<void> {
  return ui
    .showSheet<void>((close) => (
      <div style={{ padding: '22px 22px 18px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <SuccessBadge />
        <div style={{ height: 18 }} />
        <div style={{ fontSize: 23, fontWeight: 800, textAlign: 'center' }}>{opts.title}</div>
        <div style={{ height: 6 }} />
        <div style={{ fontSize: 15.5, lineHeight: 1.45, textAlign: 'center', color: ZenColors.muted }}>{opts.message}</div>
        <div style={{ height: 24 }} />
        <PrimaryButton label="Fermer" onClick={() => close()} />
      </div>
    ))
    .then(() => undefined);
}

/** Coche verte dans des cercles concentriques (paiement, commande réussis). */
export function SuccessBadge() {
  return (
    <div className="success-badge" aria-hidden>
      <span>
        <MdCheck size={46} />
      </span>
    </div>
  );
}

/** Ligne de liste Material (ListTile). */
export function ListTile(props: {
  leading?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  trailing?: ReactNode;
  onClick?: () => void;
  style?: CSSProperties;
}) {
  const content = (
    <>
      {props.leading && <span className="list-tile-leading">{props.leading}</span>}
      <span className="list-tile-text">
        <span className="list-tile-title">{props.title}</span>
        {props.subtitle && <span className="list-tile-subtitle">{props.subtitle}</span>}
      </span>
      {props.trailing && <span className="list-tile-trailing">{props.trailing}</span>}
    </>
  );
  return props.onClick ? (
    <button type="button" className="list-tile tappable" style={props.style} onClick={props.onClick}>
      {content}
    </button>
  ) : (
    <div className="list-tile" style={props.style}>
      {content}
    </div>
  );
}
