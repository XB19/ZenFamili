import { useId, type ReactNode } from 'react';

import type { ZenCard } from '../models';
import { ZenColors } from '../theme';
import { money, spacedCardNumber } from '../utils/format';
import { Fitted, ScaleDown } from './common';

const CARD_WIDTH = 500;
const CARD_HEIGHT = 322;

/** Visuel de la ZenCard, dessiné pour rester net à toutes les tailles.
 * Les coordonnées internes sont en repère 500 × 322. */
export function ZenCardView(props: { card: ZenCard; action?: ReactNode; showBalance?: boolean }) {
  const { card, action, showBalance } = props;
  return (
    <Fitted width={CARD_WIDTH} height={CARD_HEIGHT} style={{ borderRadius: 14 }}>
      <CardArt width={CARD_WIDTH} height={CARD_HEIGHT} />
      <Brand right={26} top={20} size={34} color="#A6A7AC" />
      <div style={{ position: 'absolute', left: 28, top: 118 }}>
        <Arrow />
      </div>
      <div style={{ position: 'absolute', left: 50, top: 106 }}>
        <Chip width={82} />
      </div>
      <div style={{ position: 'absolute', right: 22, top: 112, width: 320 }}>
        <ScaleDown align="right">
          <span style={{ fontSize: 35, fontWeight: 700, color: '#fff' }}>{card.owner}</span>
        </ScaleDown>
      </div>
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 186,
          textAlign: 'center',
          fontSize: 31,
          fontWeight: 600,
          letterSpacing: 2.2,
          color: '#C6E8CF',
          whiteSpace: 'nowrap',
        }}
      >
        {spacedCardNumber(card.number)}
      </div>
      {showBalance && (
        <div style={{ position: 'absolute', left: 24, top: 16, fontSize: 29, fontWeight: 800, color: '#FFE9D6' }}>
          {money(card.balance)} XOF
        </div>
      )}
      <div style={{ position: 'absolute', left: 24, top: 250, fontSize: 20, fontWeight: 700, letterSpacing: 0.6, color: '#fff' }}>
        Expire le {card.expiry}
      </div>
      <div
        style={{ position: 'absolute', left: 20, bottom: 8, fontSize: 12, fontWeight: 600, color: '#B6BAD0', whiteSpace: 'nowrap' }}
      >
        Carburants - GPL - Lubrifiants - Boutique - Lavage - Fastfoods - Service
      </div>
      {action && <div style={{ position: 'absolute', right: 24, top: 238 }}>{action}</div>}
    </Fitted>
  );
}

/** Miniature sans données personnelles, aux couleurs plus vives. */
export function ZenCardThumbnail({ width }: { width: number }) {
  return (
    <div style={{ width, flexShrink: 0 }}>
      <Fitted width={310} height={200} style={{ borderRadius: width * 0.035 }}>
        <CardArt width={310} height={200} vivid />
        <Brand right={14} top={14} size={24} color="#fff" />
        <div style={{ position: 'absolute', left: 8, top: 78 }}>
          <Arrow scale={0.55} />
        </div>
        <div style={{ position: 'absolute', left: 22, top: 66 }}>
          <Chip width={52} />
        </div>
      </Fitted>
    </div>
  );
}

function Brand(props: { right: number; top: number; size: number; color: string }) {
  return (
    <div style={{ position: 'absolute', right: props.right, top: props.top, fontSize: props.size, color: props.color, lineHeight: 1 }}>
      <span style={{ fontWeight: 800 }}>ZEN</span>
      <span style={{ fontWeight: 600 }}>CARD</span>
    </div>
  );
}

function Arrow({ scale = 1 }: { scale?: number }) {
  const w = 20 * scale;
  const h = 38 * scale;
  return (
    <svg width={w} height={h} style={{ display: 'block' }}>
      <path d={`M${w} 0 L0 ${h / 2} L${w} ${h} Z`} fill="#B9BBC0" />
    </svg>
  );
}

function Chip({ width }: { width: number }) {
  const id = useId();
  const w = width;
  const h = width * 0.9;
  const lines: [number, number, number, number][] = [
    [0.28, 0, 0.42, 0.34],
    [0.72, 0, 0.58, 0.34],
    [0.28, 1, 0.42, 0.66],
    [0.72, 1, 0.58, 0.66],
    [0, 0.34, 0.34, 0.34],
    [0, 0.66, 0.34, 0.66],
    [1, 0.34, 0.66, 0.34],
    [1, 0.66, 0.66, 0.66],
  ];
  const stroke = { stroke: '#7B6237', strokeWidth: w * 0.018, fill: 'none' };
  return (
    <svg width={w} height={h} style={{ display: 'block' }}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#C4A871" />
          <stop offset="1" stopColor="#A48B59" />
        </linearGradient>
      </defs>
      <rect width={w} height={h} rx={w * 0.1} fill={`url(#${id})`} />
      <rect x={w * 0.34} y={h * 0.34} width={w * 0.32} height={h * 0.32} rx={w * 0.08} {...stroke} />
      {lines.map(([x1, y1, x2, y2], i) => (
        <line key={i} x1={w * x1} y1={h * y1} x2={w * x2} y2={h * y2} {...stroke} />
      ))}
    </svg>
  );
}

/** Mélange une couleur `#RRGGBB` avec du noir (`Color.lerp(c, black, t)`). */
function darken(hex: string, t: number) {
  const n = parseInt(hex.slice(1), 16);
  const ch = (shift: number) => Math.round(((n >> shift) & 255) * (1 - t));
  return `rgb(${ch(16)}, ${ch(8)}, ${ch(0)})`;
}

function wavePaths(w: number, h: number) {
  const paths: { d: string; opacity: number }[] = [];
  for (let i = 0; i < 24; i++) {
    const t = i / 23;
    let d = `M${w * 0.22} ${h * (0.42 + 0.42 * t)}`;
    for (let x = 0.22; x <= 1.01; x += 0.02) {
      const bump = Math.sin((x - 0.22) * Math.PI * 1.25) * (0.18 - 0.3 * t);
      const fold = Math.exp(-Math.pow((x - 0.78) * 7, 2)) * 0.14 * (1 - t);
      d += ` L${w * x} ${h * (0.42 + 0.42 * t - bump + fold + (x - 0.22) * 0.32)}`;
    }
    paths.push({ d, opacity: 0.1 + 0.26 * t });
  }
  return paths;
}

function CardArt({ width: w, height: h, vivid = false }: { width: number; height: number; vivid?: boolean }) {
  const id = useId();
  const navy = vivid ? '#0B2BD6' : ZenColors.cardNavy;
  const green = vivid ? '#84C041' : ZenColors.cardGreen;
  const deep = vivid ? '#0E5BB8' : ZenColors.cardDeep;
  const arc = { fill: 'none', stroke: 'rgba(255,255,255,.16)', strokeWidth: 1.4 };
  return (
    <svg width={w} height={h} style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, display: 'block' }}>
      <defs>
        <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={w} y2={h / 2}>
          <stop offset="0" stopColor={darken(green, 0.35)} />
          <stop offset="1" stopColor={green} />
        </linearGradient>
      </defs>
      <rect width={w} height={h} fill={navy} />
      {/* Forme sombre en haut à droite. */}
      <circle cx={w * 1.02} cy={h * 0.42} r={h * 0.36} fill="#00108F" />
      {/* Anneau ZENER en spirale, comme le logo : vert, croissant bleu, disque. */}
      <circle cx={w * 0.12} cy={h * 0.295} r={w * 0.374} fill={`url(#${id})`} />
      <circle cx={w * 0.08} cy={h * 0.4} r={w * 0.255} fill={vivid ? '#1C7CC4' : '#17608F'} />
      <circle cx={w * 0.14} cy={h * 0.5} r={w * 0.19} fill={deep} />
      {/* Arcs clairs de l'anneau. */}
      <circle cx={w * 0.04} cy={h * 0.62} r={w * 0.44} {...arc} />
      <circle cx={w * -0.02} cy={h * 0.5} r={w * 0.38} {...arc} />
      {/* Ondes fines autour du numéro de carte. */}
      {wavePaths(w, h).map((p, i) => (
        <path key={i} d={p.d} fill="none" stroke="#fff" strokeOpacity={p.opacity} strokeWidth={0.8} />
      ))}
    </svg>
  );
}
