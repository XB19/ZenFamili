import { useState } from 'react';
import { MdClose, MdSearch } from 'react-icons/md';

import { placeTitle, type PlaceKind } from '../models';
import { useNav } from '../navigation';
import { appState, useAppState } from '../state/appState';
import { ZenColors } from '../theme';
import { useUi } from '../ui';
import { EmptyMessage, SectionHead, useSize } from '../widgets/common';
import { Chips } from '../widgets/kit';
import { NotificationsButton, Scaffold, useShellInset } from '../widgets/scaffold';
import { NotificationsScreen } from './NotificationsScreen';
import { MapToggle, PlaceCard, PlaceRow, PlacesMap, showPlaceSheet } from './PlaceViews';

const tabs: { label: string; value: PlaceKind }[] = [
  { label: 'Oasis', value: 'oasis' },
  { label: 'Bonici', value: 'bonici' },
  { label: 'Daba', value: 'daba' },
  { label: 'Points de vente', value: 'pos' },
];

export function StationsScreen() {
  useAppState();
  const [kind, setKind] = useState<PlaceKind>('oasis');
  const [map, setMap] = useState(true);
  const [query, setQuery] = useState('');
  const nav = useNav();
  const ui = useUi();
  const inset = useShellInset();
  const [panelRef, panel] = useSize<HTMLDivElement>();
  const [headerRef, head] = useSize<HTMLDivElement>();
  const q = query.trim().toLowerCase();
  const places = appState.placesOf(kind).filter((p) => !q || `${placeTitle(p)} ${p.city}`.toLowerCase().includes(q));

  const header = (
    <div
      className="on-brand"
      style={{
        padding: '14px 16px 16px',
        color: '#fff',
        borderRadius: '0 0 26px 26px',
        boxShadow: '0 10px 26px rgba(10,79,134,.25)',
        background: `radial-gradient(circle at 92% -30%, rgba(139,198,58,.45), rgba(139,198,58,0) 55%), linear-gradient(135deg, ${ZenColors.blue} 0%, ${ZenColors.blueDeep} 100%)`,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 13.5, fontWeight: 700, opacity: 0.8 }}>{places.length} établissement{places.length > 1 ? 's' : ''}</div>
          <div style={{ fontSize: 23, fontWeight: 800, lineHeight: 1.15 }}>Stations près de vous</div>
        </div>
        <MapToggle map={map} onChange={setMap} />
        <NotificationsButton glass onClick={() => nav.push(<NotificationsScreen />)} />
      </div>
      <div style={{ height: 12 }} />
      <label className="zen-field" style={{ minHeight: 50, borderRadius: 999, border: 'none', color: ZenColors.ink }}>
        <span className="zen-field-icon">
          <MdSearch size={22} />
        </span>
        <input
          className="zen-field-input"
          style={{ padding: '13px 0' }}
          placeholder="Rechercher par nom ou par ville"
          aria-label="Rechercher une station"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {query && (
          <button type="button" className="icon-button" aria-label="Effacer" onClick={() => setQuery('')} style={{ width: 44, height: 44 }}>
            <MdClose size={20} />
          </button>
        )}
      </label>
      <div style={{ height: 10 }} />
      <Chips options={tabs} value={kind} onChange={setKind} />
    </div>
  );

  return (
    <Scaffold bar={<div />} barHeight={0} back={false} bodyStyle={{ overflow: 'hidden', position: 'relative' }}>
      {map ? (
        <>
          <PlacesMap
            places={places}
            onSelect={(p) => showPlaceSheet(ui, p)}
            style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }}
            insets={{ top: head.height, bottom: panel.height }}
            controlsStyle={{ bottom: panel.height + 14 }}
            attributionStyle={{ bottom: panel.height + 2, borderRadius: '0 6px 0 0' }}
          />
          <div ref={headerRef} style={{ position: 'absolute', top: 0, left: 0, right: 0, zIndex: 1 }}>
            {header}
          </div>
          <div
            ref={panelRef}
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              zIndex: 1,
              padding: `14px 16px ${inset - 6}px`,
              background: ZenColors.page,
              borderRadius: '28px 28px 0 0',
              boxShadow: '0 -10px 30px rgba(16,42,74,.12)',
            }}
          >
            <SectionHead title="À proximité" action="Voir tout" onAction={() => setMap(false)} style={{ paddingBottom: 6 }} />
            {places.length === 0 ? (
              <div style={{ padding: '18px 4px 24px', color: ZenColors.muted, fontSize: 15, fontWeight: 500 }}>Aucun établissement trouvé.</div>
            ) : (
              <div className="h-scroll">
                {places.map((p) => (
                  <PlaceCard key={p.id} place={p} onClick={() => showPlaceSheet(ui, p)} width={156} imageHeight={76} />
                ))}
              </div>
            )}
          </div>
        </>
      ) : (
        <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
          {header}
          <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', display: 'flex', flexDirection: 'column', paddingTop: 14 }}>
            {places.length === 0 ? (
              <EmptyMessage>Aucun établissement trouvé.</EmptyMessage>
            ) : (
              <div style={{ paddingBottom: inset + 8 }}>
                {places.map((p) => (
                  <PlaceRow key={p.id} place={p} onClick={() => showPlaceSheet(ui, p)} />
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </Scaffold>
  );
}
