import type { CSSProperties, ReactNode } from 'react';
import {
  MdCall,
  MdChevronRight,
  MdDirections,
  MdOutlineAccessTime,
  MdOutlineMap,
  MdOutlinePlace,
  MdOutlineViewList,
} from 'react-icons/md';

import * as MockData from '../data/mockData';
import { hoursLabel, isOpen, placeKindNames, placeTitle, type Place, type PlaceKind } from '../models';
import { softShadow, ZenColors } from '../theme';
import { useUi } from '../ui';
import { directionsUrl, kmLabel } from '../utils/geo';
import { openLink } from '../utils/links';
import { MapView } from '../widgets/MapView';
import { StatusPill } from '../widgets/kit';

type Ui = ReturnType<typeof useUi>;

export const kindColors: Record<PlaceKind, string> = {
  oasis: ZenColors.blue,
  bonici: '#E5531A',
  daba: '#3E8E2B',
  pos: '#8E44AD',
};

/** Visuel de chaque type de lieu, faute de photos par établissement dans l'API. */
const kindArt: Record<PlaceKind, { image: string; background: string; cover: boolean }> = {
  oasis: { image: 'assets/images/hero_oasis.jpg', background: ZenColors.blue, cover: true },
  bonici: { image: 'assets/images/cat_bonici.png', background: 'linear-gradient(135deg, #FFE3D3, #FFC9A8)', cover: false },
  daba: { image: 'assets/images/cat_daba.png', background: 'linear-gradient(135deg, #E4F3D6, #C9E7AD)', cover: false },
  pos: { image: 'assets/images/logo_ring.png', background: 'linear-gradient(135deg, #EFE4F6, #DCC8EC)', cover: false },
};

export const callPlace = (ui: Ui, place: Place) =>
  openLink(ui, place.phone ? `tel:${place.phone.replace(/\s/g, '')}` : '', 'Numéro de ce lieu non renseigné.');

export const routeTo = (ui: Ui, place: { lat: number; lng: number }) => openLink(ui, directionsUrl(place), '');

/** Durée indicative en voiture en ville (25 km/h de moyenne). */
export const driveMinutes = (km: number) => Math.max(2, Math.round((km / 25) * 60));
export const driveLabel = (km: number) => {
  const min = driveMinutes(km);
  return min < 60 ? `${min} min` : `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, '0')}`;
};

export function OpenPill({ place }: { place: Place }) {
  return isOpen(place) ? <StatusPill label="Ouvert" tone="green" /> : <StatusPill label="Fermé" tone="red" />;
}

/** Photo de l'Oasis (recadrée sur l'auvent) ou visuel de l'enseigne. */
export function PlaceThumb(props: { kind: PlaceKind; width: number | string; height: number | string; radius?: number; style?: CSSProperties }) {
  const art = kindArt[props.kind];
  return (
    <div
      aria-hidden
      style={{
        width: props.width,
        height: props.height,
        flexShrink: 0,
        borderRadius: props.radius ?? 16,
        overflow: 'hidden',
        background: art.cover ? `${art.background} url(${art.image}) 42% 8% / auto 175% no-repeat` : art.background,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        ...props.style,
      }}
    >
      {!art.cover && <img src={art.image} alt="" style={{ width: '46%', height: '62%', objectFit: 'contain' }} />}
    </div>
  );
}

/** Itinéraire et appel d'un lieu. */
export function PlaceActions({ place }: { place: Place }) {
  const ui = useUi();
  return (
    <div style={{ display: 'flex', gap: 10 }}>
      <button
        type="button"
        className="primary-button"
        style={{ height: 52, fontSize: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
        onClick={() => routeTo(ui, place)}
      >
        <MdDirections size={22} />
        <span>Itinéraire</span>
      </button>
      <button
        type="button"
        className="secondary-button"
        style={{ height: 52, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
        onClick={() => callPlace(ui, place)}
      >
        <MdCall size={20} />
        <span>Appeler</span>
      </button>
    </div>
  );
}

/** Distance et horaires, en petites pastilles. */
function Facts({ place, compact }: { place: Place; compact?: boolean }) {
  const size = compact ? 13 : 14.5;
  const icon = compact ? 15 : 18;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: compact ? 10 : 16, color: ZenColors.muted, fontSize: size, fontWeight: 600 }}>
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
        <MdOutlinePlace size={icon} />
        <span>{kmLabel(place.distanceKm)}</span>
      </span>
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
        <MdOutlineAccessTime size={icon} />
        <span>{driveLabel(place.distanceKm)}</span>
      </span>
    </div>
  );
}

export function PlaceDetails({ place }: { place: Place }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
      <PlaceThumb kind={place.kind} width={64} height={64} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span className="clamp-1" style={{ flex: 1, fontSize: 18, fontWeight: 800 }}>
            {placeTitle(place)}
          </span>
          <OpenPill place={place} />
        </div>
        <div className="clamp-1" style={{ fontSize: 14.5, color: ZenColors.muted, margin: '2px 0 4px' }}>
          {place.address} · {hoursLabel(place)}
        </div>
        <Facts place={place} compact />
      </div>
    </div>
  );
}

/** Fiche en bas d'écran : photo, nom, adresse, distance, horaires, Itinéraire, Appeler. */
export function showPlaceSheet(ui: Ui, place: Place) {
  return ui.showSheet(() => (
    <div style={{ padding: '14px 20px 20px' }}>
      <div style={{ position: 'relative' }}>
        <PlaceThumb kind={place.kind} width="100%" height={150} radius={20} />
        <span style={{ position: 'absolute', top: 12, right: 12 }}>
          <OpenPill place={place} />
        </span>
      </div>
      <div style={{ height: 14 }} />
      <div style={{ fontSize: 13, fontWeight: 700, color: kindColors[place.kind], textTransform: 'uppercase', letterSpacing: 0.6 }}>
        {placeKindNames[place.kind]}
      </div>
      <div style={{ fontSize: 22, fontWeight: 800 }}>{place.name}</div>
      <div style={{ fontSize: 15, color: ZenColors.muted, margin: '2px 0 10px' }}>
        {place.address} · {hoursLabel(place)}
      </div>
      <Facts place={place} />
      <div style={{ height: 18 }} />
      <PlaceActions place={place} />
    </div>
  ));
}

/** Ligne de liste en carte : vignette, nom, ville, distance. */
export function PlaceRow(props: { place: Place; onClick: () => void; trailing?: ReactNode; selected?: boolean }) {
  const { place } = props;
  return (
    <button
      type="button"
      className="tappable"
      onClick={props.onClick}
      aria-pressed={props.selected}
      style={{
        width: 'calc(100% - 32px)',
        margin: '0 16px 10px',
        padding: 10,
        display: 'flex',
        alignItems: 'center',
        textAlign: 'left',
        background: props.selected ? ZenColors.tint : '#fff',
        border: `1.5px solid ${props.selected ? ZenColors.blue : ZenColors.line}`,
        borderRadius: 18,
        boxShadow: softShadow,
      }}
    >
      <PlaceThumb kind={place.kind} width={58} height={58} radius={14} />
      <span style={{ width: 12 }} />
      <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <span className="clamp-1" style={{ fontSize: 16.5, fontWeight: 800, color: ZenColors.ink }}>
          {placeTitle(place)}
        </span>
        <span className="clamp-1" style={{ fontSize: 14, fontWeight: 500, color: ZenColors.muted, margin: '1px 0 3px' }}>
          {place.city}
        </span>
        <Facts place={place} compact />
      </span>
      {props.trailing ?? <MdChevronRight size={24} color={ZenColors.muted} />}
    </button>
  );
}

/** Carte verticale des rangées défilantes (« Stations proches »). */
export function PlaceCard(props: { place: Place; onClick: () => void; width?: number; imageHeight?: number }) {
  const { place } = props;
  const width = props.width ?? 176;
  return (
    <button
      type="button"
      className="tappable"
      onClick={props.onClick}
      style={{
        width,
        padding: 8,
        textAlign: 'left',
        background: '#fff',
        border: `1px solid ${ZenColors.line}`,
        borderRadius: 20,
        boxShadow: softShadow,
      }}
    >
      <div style={{ position: 'relative' }}>
        <PlaceThumb kind={place.kind} width="100%" height={props.imageHeight ?? 104} radius={14} />
        <span style={{ position: 'absolute', top: 8, right: 8 }}>
          <OpenPill place={place} />
        </span>
      </div>
      <div style={{ padding: '10px 4px 4px' }}>
        <div className="clamp-1" style={{ fontSize: 15.5, fontWeight: 800 }}>
          {placeTitle(place)}
        </div>
        <div className="clamp-1" style={{ fontSize: 13, color: ZenColors.muted, margin: '1px 0 8px' }}>
          {place.city}
        </div>
        <Facts place={place} compact />
      </div>
    </button>
  );
}

export function PlacesMap(props: {
  places: Place[];
  onSelect: (place: Place) => void;
  style?: CSSProperties;
  controlsStyle?: CSSProperties;
  attributionStyle?: CSSProperties;
  insets?: { top: number; bottom: number };
}) {
  // Cadre les lieux les plus proches ; les autres restent accessibles en dézoomant.
  const nearest = props.places.slice().sort((a, b) => a.distanceKm - b.distanceKm).slice(0, 4);
  return (
    <MapView
      insets={props.insets}
      fitTo={nearest}
      style={props.style}
      controlsStyle={props.controlsStyle}
      attributionStyle={props.attributionStyle}
      user={MockData.userPosition}
      markers={props.places.map((p) => ({
        id: p.id,
        lat: p.lat,
        lng: p.lng,
        color: kindColors[p.kind],
        label: placeTitle(p),
        icon: <PlaceThumb kind={p.kind} width="100%" height="100%" radius={0} />,
      }))}
      onMarker={(id) => {
        const place = props.places.find((p) => p.id === id);
        if (place) props.onSelect(place);
      }}
    />
  );
}

/** Bascule carte / liste, bouton rond. */
export function MapToggle(props: { map: boolean; onChange: (map: boolean) => void }) {
  return (
    <button
      type="button"
      className="round-button"
      aria-label={props.map ? 'Affichage en liste' : 'Carte'}
      title={props.map ? 'Affichage en liste' : 'Carte'}
      onClick={() => props.onChange(!props.map)}
    >
      {props.map ? <MdOutlineViewList size={22} /> : <MdOutlineMap size={22} />}
    </button>
  );
}
