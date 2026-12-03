import { useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { MdAdd, MdMyLocation, MdPlace, MdRemove } from 'react-icons/md';

import type { LatLng } from '../utils/geo';
import { useSize } from './common';

export interface MapMarker extends LatLng {
  id: string;
  color: string;
  label?: string;
  /** Vignette dans la tête du repère ; sinon une épingle de la couleur du repère. */
  icon?: ReactNode;
}

const TILE = 256;
const MIN_ZOOM = 3;
const MAX_ZOOM = 18;
const TAP_SLOP = 6;

function project(p: LatLng, z: number) {
  const size = TILE * 2 ** z;
  const sin = Math.sin((p.lat * Math.PI) / 180);
  return {
    x: ((p.lng + 180) / 360) * size,
    y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * size,
  };
}

function unproject(x: number, y: number, z: number): LatLng {
  const size = TILE * 2 ** z;
  const n = Math.PI - (2 * Math.PI * y) / size;
  return { lat: (180 / Math.PI) * Math.atan(Math.sinh(n)), lng: (x / size) * 360 - 180 };
}

/** Zoom le plus fort qui montre tous les points dans la zone visible, c'est-à-dire
 * hors des bandes `insets.top` et `insets.bottom` couvertes par d'autres éléments. */
function fitView(points: LatLng[], width: number, height: number, insets = { top: 0, bottom: 0 }) {
  if (points.length === 0) return { center: { lat: 6.1775, lng: 1.2155 }, zoom: 12 };
  const visible = Math.max(120, height - insets.top - insets.bottom);
  const lats = points.map((p) => p.lat);
  const lngs = points.map((p) => p.lng);
  const middle = { lat: (Math.min(...lats) + Math.max(...lats)) / 2, lng: (Math.min(...lngs) + Math.max(...lngs)) / 2 };
  let zoom = 16;
  for (; zoom > MIN_ZOOM; zoom--) {
    const a = project({ lat: Math.max(...lats), lng: Math.min(...lngs) }, zoom);
    const b = project({ lat: Math.min(...lats), lng: Math.max(...lngs) }, zoom);
    if (b.x - a.x < width - 70 && b.y - a.y < visible - 90) break;
  }
  // Le milieu des points se place au milieu de la zone visible.
  const m = project(middle, zoom);
  const shift = (insets.bottom - insets.top) / 2;
  return { center: unproject(m.x, m.y + shift, zoom), zoom };
}

/** Carte à tuiles (OpenStreetMap) : glisser pour se déplacer, boutons ou molette
 * pour zoomer. Les repères se touchent ; `onTap` reçoit le point touché. */
export function MapView(props: {
  markers: MapMarker[];
  user?: LatLng;
  /** Repère déplaçable (choix d'une adresse). */
  pin?: LatLng;
  onMarker?: (id: string) => void;
  onTap?: (p: LatLng) => void;
  style?: CSSProperties;
  /** Position des boutons de zoom (au-dessus d'un panneau superposé, par exemple). */
  controlsStyle?: CSSProperties;
  attributionStyle?: CSSProperties;
  /** Bandes du haut et du bas couvertes par d'autres éléments. */
  insets?: { top: number; bottom: number };
  /** Points à cadrer au départ (par défaut : tous les repères). */
  fitTo?: LatLng[];
}) {
  const [ref, size] = useSize<HTMLDivElement>();
  const [view, setView] = useState<{ center: LatLng; zoom: number } | null>(null);
  const drag = useRef<{ x: number; y: number; start: { x: number; y: number }; moved: boolean } | null>(null);

  const fitPoints = [...(props.fitTo ?? props.markers), ...(props.user ? [props.user] : []), ...(props.pin ? [props.pin] : [])];
  const current = view ?? (size.width > 0 ? fitView(props.pin ? [props.pin] : fitPoints, size.width, size.height, props.insets) : null);

  const zoomBy = (delta: number) => {
    if (!current) return;
    setView({ center: current.center, zoom: Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, current.zoom + delta)) });
  };

  const body = () => {
    if (!current) return null;
    const { zoom } = current;
    const c = project(current.center, zoom);
    const left = c.x - size.width / 2;
    const top = c.y - size.height / 2;
    const count = 2 ** zoom;
    const tiles = [];
    for (let tx = Math.floor(left / TILE); tx <= Math.floor((left + size.width) / TILE); tx++) {
      for (let ty = Math.floor(top / TILE); ty <= Math.floor((top + size.height) / TILE); ty++) {
        if (ty < 0 || ty >= count) continue;
        const wrapped = ((tx % count) + count) % count;
        tiles.push(
          <img
            key={`${zoom}/${tx}/${ty}`}
            className="tile"
            alt=""
            draggable={false}
            src={`https://tile.openstreetmap.org/${zoom}/${wrapped}/${ty}.png`}
            style={{ left: tx * TILE - left, top: ty * TILE - top }}
          />,
        );
      }
    }
    const at = (p: LatLng) => {
      const q = project(p, zoom);
      return { left: q.x - left, top: q.y - top };
    };
    return (
      <>
        {tiles}
        {props.user && (
          <span
            aria-label="Votre position"
            style={{
              position: 'absolute',
              ...at(props.user),
              width: 18,
              height: 18,
              transform: 'translate(-50%, -50%)',
              borderRadius: '50%',
              background: '#1A73E8',
              border: '3px solid #fff',
              boxShadow: '0 0 0 8px rgba(26,115,232,.2)',
            }}
          />
        )}
        {props.markers.map((m) => (
          <button
            key={m.id}
            type="button"
            className="map-marker"
            aria-label={m.label ?? m.id}
            style={at(m)}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => props.onMarker?.(m.id)}
          >
            {m.icon ? (
              <span className="map-pin">
                <span className="head" style={{ background: m.color }}>
                  {m.icon}
                </span>
                <span className="tip" style={{ background: m.color }} />
              </span>
            ) : (
              <MdPlace size={38} color={m.color} style={{ filter: 'drop-shadow(0 1px 2px rgba(0,0,0,.4))' }} />
            )}
          </button>
        ))}
        {props.pin && (
          <span className="map-marker" style={{ ...at(props.pin), pointerEvents: 'none' }}>
            <MdPlace size={46} color="#D93025" style={{ filter: 'drop-shadow(0 2px 3px rgba(0,0,0,.45))' }} />
          </span>
        )}
      </>
    );
  };

  return (
    <div
      ref={ref}
      className="map"
      style={props.style}
      onPointerDown={(e) => {
        if (!current) return;
        drag.current = { x: e.clientX, y: e.clientY, start: project(current.center, current.zoom), moved: false };
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d || !current) return;
        const dx = e.clientX - d.x;
        const dy = e.clientY - d.y;
        if (!d.moved && Math.hypot(dx, dy) < TAP_SLOP) return;
        if (!d.moved) e.currentTarget.setPointerCapture(e.pointerId);
        d.moved = true;
        setView({ center: unproject(d.start.x - dx, d.start.y - dy, current.zoom), zoom: current.zoom });
      }}
      onPointerUp={(e) => {
        const d = drag.current;
        drag.current = null;
        if (!d || d.moved || !current || !props.onTap) return;
        const rect = e.currentTarget.getBoundingClientRect();
        const c = project(current.center, current.zoom);
        props.onTap(unproject(c.x - size.width / 2 + (e.clientX - rect.left), c.y - size.height / 2 + (e.clientY - rect.top), current.zoom));
      }}
      onPointerCancel={() => (drag.current = null)}
      onWheel={(e) => zoomBy(e.deltaY < 0 ? 1 : -1)}
    >
      {body()}
      <div className="map-controls" style={props.controlsStyle} onPointerDown={(e) => e.stopPropagation()}>
        {props.user && (
          <button type="button" aria-label="Centrer sur ma position" onClick={() => setView({ center: props.user!, zoom: Math.max(current?.zoom ?? 13, 13) })}>
            <MdMyLocation size={22} />
          </button>
        )}
        <button type="button" aria-label="Zoomer" onClick={() => zoomBy(1)}>
          <MdAdd size={24} />
        </button>
        <button type="button" aria-label="Dézoomer" onClick={() => zoomBy(-1)}>
          <MdRemove size={24} />
        </button>
      </div>
      <div className="map-attribution" style={props.attributionStyle}>© OpenStreetMap</div>
    </div>
  );
}
