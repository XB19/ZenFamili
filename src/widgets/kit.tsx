import { useRef, type CSSProperties, type ReactNode } from 'react';
import { MdArrowDropDown, MdCheck, MdFastfood, MdPhoneIphone } from 'react-icons/md';

import * as Constants from '../data/constants';
import { ZenColors } from '../theme';
import { dateTimeLabel } from '../utils/format';

/** `90000001` -> `90 00 00 01`. */
export const groupedPhone = (digits: string) => digits.replace(/(\d{2})(?=\d)/g, '$1 ');
export const fullPhone = (dial: string, phone: string) => `${dial} ${groupedPhone(phone)}`;

export const PHONE_LENGTH = 8;

/** Liste déroulante au style des champs ZenFamili. */
export function SelectField(props: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
  error?: string | null;
  style?: CSSProperties;
}) {
  return (
    <div style={props.style}>
      <label className={`zen-field zen-select${props.error ? ' has-error' : ''}`}>
        <span className="zen-field-label">{props.label}</span>
        <select
          value={props.value}
          onChange={(e) => props.onChange(e.target.value)}
          style={{ color: props.value ? ZenColors.ink : '#49454F' }}
        >
          <option value="" disabled hidden>
            {props.label}
          </option>
          {props.options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <MdArrowDropDown size={24} className="zen-select-arrow" />
      </label>
      {props.error && <div className="field-error">{props.error}</div>}
    </div>
  );
}

/** Numéro de téléphone avec indicatif (Togo par défaut, Bénin, Burkina Faso). */
export function PhoneField(props: {
  dial: string;
  phone: string;
  onDial: (dial: string) => void;
  onPhone: (phone: string) => void;
  error?: string | null;
  hint?: string;
  autoFocus?: boolean;
}) {
  return (
    <div>
      <div className={`zen-field${props.error ? ' has-error' : ''}`}>
        <span className="zen-field-icon">
          <MdPhoneIphone size={24} />
        </span>
        {/* Seul l'indicatif s'affiche ; la liste ouverte montre aussi le pays. */}
        <span style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', color: ZenColors.ink, fontSize: 16, fontWeight: 700 }}>
          {props.dial}
          <MdArrowDropDown size={22} color={ZenColors.muted} />
          <select
            aria-label="Indicatif du pays"
            value={props.dial}
            onChange={(e) => props.onDial(e.target.value)}
            style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', opacity: 0, cursor: 'pointer' }}
          >
            {Constants.countries.map((c) => (
              <option key={c.dial} value={c.dial}>
                {c.dial} {c.name}
              </option>
            ))}
          </select>
        </span>
        <span style={{ width: 1, height: 26, background: ZenColors.line, marginLeft: 4 }} />
        <input
          className="zen-field-input"
          style={{ paddingLeft: 12 }}
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          placeholder={props.hint ?? 'Numéro de téléphone'}
          aria-label={props.hint ?? 'Numéro de téléphone'}
          value={groupedPhone(props.phone)}
          autoFocus={props.autoFocus}
          onChange={(e) => props.onPhone(e.target.value.replace(/\D/g, '').slice(0, PHONE_LENGTH))}
        />
      </div>
      {props.error && <div className="field-error">{props.error}</div>}
    </div>
  );
}

/** Code reçu par SMS : une case par chiffre, collage accepté. */
export function OtpInput(props: { length: number; value: string; onChange: (value: string) => void }) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const digits = Array.from({ length: props.length }, (_, i) => props.value[i] ?? '');
  const set = (index: number, raw: string) => {
    const typed = raw.replace(/\D/g, '');
    if (typed.length > 1) {
      // Collage du code entier, ou saisie automatique du SMS.
      const next = typed.slice(0, props.length);
      props.onChange(next);
      refs.current[Math.min(next.length, props.length - 1)]?.focus();
      return;
    }
    const chars = digits.slice();
    chars[index] = typed;
    props.onChange(chars.join('').slice(0, props.length));
    if (typed && index < props.length - 1) refs.current[index + 1]?.focus();
  };
  return (
    <div className="otp">
      {digits.map((d, i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          value={d}
          inputMode="numeric"
          autoComplete={i === 0 ? 'one-time-code' : 'off'}
          aria-label={`Chiffre ${i + 1}`}
          autoFocus={i === 0}
          onChange={(e) => set(i, e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Backspace' && !d && i > 0) refs.current[i - 1]?.focus();
          }}
        />
      ))}
    </div>
  );
}

export function Chips<T extends string>(props: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="chips" role="tablist">
      {props.options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={o.value === props.value}
          className={`chip${o.value === props.value ? ' selected' : ''}`}
          onClick={() => props.onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export type Tone = 'blue' | 'green' | 'orange' | 'grey' | 'red';

const tones: Record<Tone, [string, string]> = {
  blue: [ZenColors.blue, ZenColors.tint],
  green: [ZenColors.success, ZenColors.successTint],
  orange: ['#B26A00', '#FFF2DE'],
  grey: ['#6B6B6B', '#EFEFEF'],
  red: [ZenColors.danger, ZenColors.dangerTint],
};

export function StatusPill({ label, tone }: { label: string; tone: Tone }) {
  const [color, background] = tones[tone];
  return (
    <span className="status-pill" style={{ color, background }}>
      {label}
    </span>
  );
}

export interface Step {
  label: string;
  date?: Date;
}

/** Étapes d'une commande : les `reached` premières sont franchies. */
export function StepTimeline(props: { steps: Step[]; reached: number; failed?: boolean }) {
  return (
    <div>
      {props.steps.map((step, i) => {
        const done = i < props.reached;
        const current = i === props.reached - 1;
        const color = done ? (props.failed && current ? ZenColors.danger : ZenColors.blue) : '#C8C8C8';
        const last = i === props.steps.length - 1;
        return (
          <div key={step.label} style={{ display: 'flex', alignItems: 'stretch' }}>
            <div style={{ width: 28, flexShrink: 0, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <span
                style={{
                  width: 24,
                  height: 24,
                  flexShrink: 0,
                  borderRadius: '50%',
                  background: done ? color : '#fff',
                  border: `2px solid ${color}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: current ? `0 0 0 5px ${props.failed ? ZenColors.dangerTint : ZenColors.tint}` : undefined,
                }}
              >
                {done && <MdCheck size={15} color="#fff" />}
              </span>
              {!last && <span style={{ flex: 1, width: 2, minHeight: 22, background: i < props.reached - 1 ? ZenColors.blue : '#DDDDDD' }} />}
            </div>
            <div style={{ width: 12, flexShrink: 0 }} />
            <div style={{ flex: 1, paddingBottom: last ? 0 : 16, minHeight: 24 }}>
              <div style={{ fontSize: 16, fontWeight: current ? 700 : 600, color: done ? ZenColors.ink : '#9A9A9A', lineHeight: '24px' }}>
                {step.label}
              </div>
              {step.date && <div style={{ fontSize: 13, color: '#6E6E6E' }}>{dateTimeLabel(step.date)}</div>}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** Image d'un produit, ou pictogramme quand l'API n'en fournit pas. */
export function ProductImage(props: { src?: string; size: number | string; height?: number | string; style?: CSSProperties }) {
  const height = props.height ?? props.size;
  if (props.src) {
    return <img src={props.src} alt="" style={{ width: props.size, height, objectFit: 'contain', flexShrink: 0, ...props.style }} />;
  }
  return (
    <span
      aria-hidden
      style={{
        width: props.size,
        height,
        flexShrink: 0,
        borderRadius: 12,
        background: ZenColors.tint,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: ZenColors.blue,
        ...props.style,
      }}
    >
      <MdFastfood size={typeof props.size === 'number' ? Math.min(props.size * 0.5, 72) : 64} />
    </span>
  );
}

export function Radio({ checked }: { checked: boolean }) {
  return <span className={`radio${checked ? ' checked' : ''}`} aria-hidden />;
}

/** Ligne « libellé … valeur » des récapitulatifs. */
export function InfoRow(props: { label: ReactNode; value: ReactNode; strong?: boolean; color?: string }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '4px 0' }}>
      <span style={{ fontSize: 15.5, fontWeight: 600, color: props.strong ? ZenColors.ink : ZenColors.muted }}>{props.label}</span>
      <span
        style={{
          fontSize: props.strong ? 18 : 15.5,
          fontWeight: props.strong ? 800 : 700,
          color: props.color ?? ZenColors.ink,
          textAlign: 'right',
        }}
      >
        {props.value}
      </span>
    </div>
  );
}

export function SheetTitle({ children }: { children: ReactNode }) {
  return <div style={{ padding: '16px 20px 8px', fontSize: 21, fontWeight: 800 }}>{children}</div>;
}

/** Bloc blanc à coins arrondis et ombre légère (sections de récapitulatif). */
export function Panel(props: { children: ReactNode; style?: CSSProperties; title?: ReactNode }) {
  return (
    <div className="card" style={{ padding: 16, ...props.style }}>
      {props.title && <div style={{ fontSize: 16.5, fontWeight: 800, color: ZenColors.ink, marginBottom: 8 }}>{props.title}</div>}
      {props.children}
    </div>
  );
}
