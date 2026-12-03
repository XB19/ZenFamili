import { useState, type ReactNode } from 'react';
import { MdReceiptLong } from 'react-icons/md';

import * as MockData from '../data/mockData';
import { brandNames, placeTitle, type Order } from '../models';
import { useNav } from '../navigation';
import { foodStatusLabel, useAppState, type AppState } from '../state/appState';
import { ZenColors } from '../theme';
import { useUi } from '../ui';
import { dateTimeLabel, money, spacedCardNumber } from '../utils/format';
import { EmptyMessage, PillButton, SectionHead } from '../widgets/common';
import { Chips, InfoRow, ProductImage, StatusPill, type Tone } from '../widgets/kit';
import { BrandBar, Scaffold, SearchScaffold, useShellInset } from '../widgets/scaffold';
import { ZenCardThumbnail } from '../widgets/ZenCardView';
import { cardOrderStatus, CardOrderTrackingScreen, OrderCardScreen } from './CardOrderScreens';
import { openCategory } from './CatalogScreens';
import { FoodOrderTrackingScreen, foodOrderTone } from './FoodOrderScreens';
import { NotificationsScreen } from './NotificationsScreen';

type Filter = 'all' | 'products' | 'food' | 'cards';

const filters: { value: Filter; label: string }[] = [
  { value: 'all', label: 'Toutes' },
  { value: 'products', label: 'Produits' },
  { value: 'food', label: 'Repas et courses' },
  { value: 'cards', label: 'Cartes' },
];

interface Entry {
  key: string;
  kind: Exclude<Filter, 'all'>;
  date: Date;
  title: string;
  lines: string[];
  amount: number;
  status: { label: string; tone: Tone };
  image: ReactNode;
  search: string;
  open: () => void;
}

type Nav = ReturnType<typeof useNav>;
type Ui = ReturnType<typeof useUi>;

/** Toutes les commandes du compte, des plus récentes aux plus anciennes. */
function entries(state: AppState, nav: Nav, ui: Ui): Entry[] {
  const list: Entry[] = [
    ...state.orders.map<Entry>((o) => ({
      key: o.ref,
      kind: 'products',
      date: o.date,
      title: o.product.name,
      lines: [`Quantité: ${o.quantity} — ${o.ref}`, ...(o.beneficiary != null ? [`Cadeau pour ${o.beneficiary}`] : [])],
      amount: o.total,
      status: { label: 'Payée', tone: 'green' },
      image: <ProductImage src={o.product.images[0]} size={48} />,
      search: `${o.product.name} ${o.ref}`,
      open: () => showProductOrder(ui, o),
    })),
    ...state.foodOrders.map<Entry>((o) => ({
      key: o.ref,
      kind: 'food',
      date: o.date,
      title: `${brandNames[o.brand]} · ${o.items.length} article${o.items.length > 1 ? 's' : ''}`,
      lines: [`${placeTitle(o.shop)} — ${o.ref}`, o.mode === 'delivery' ? 'Livraison' : 'Retrait sur place'],
      amount: o.total,
      status: { label: foodStatusLabel(o), tone: foodOrderTone(o) },
      image: <ProductImage src={o.items[0]?.product.images[0]} size={48} />,
      search: `${o.ref} ${o.brand} ${o.shop.name} ${o.items.map((i) => i.product.name).join(' ')}`,
      open: () => nav.push(<FoodOrderTrackingScreen orderRef={o.ref} />),
    })),
    ...state.cardOrders.map<Entry>((o) => ({
      key: o.ref,
      kind: 'cards',
      date: o.date,
      title: o.type.name,
      lines: [`Retrait : ${placeTitle(o.pickup)}`, o.ref],
      amount: o.total,
      status: cardOrderStatus(o),
      image: <ZenCardThumbnail width={54} />,
      search: `${o.ref} ${o.type.name} carte zencard`,
      open: () => nav.push(<CardOrderTrackingScreen orderRef={o.ref} />),
    })),
  ];
  return list.sort((a, b) => b.date.getTime() - a.date.getTime());
}

function showProductOrder(ui: Ui, o: Order) {
  return ui.showSheet(() => (
    <div style={{ padding: 20 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <span style={{ flex: 1, fontSize: 20, fontWeight: 700 }}>{o.product.name}</span>
        <StatusPill label="Payée" tone="green" />
      </div>
      <div style={{ height: 10 }} />
      <InfoRow label="Référence" value={o.ref} />
      <InfoRow label="Date" value={dateTimeLabel(o.date)} />
      <InfoRow label="Quantité" value={o.quantity} />
      {o.detail && <InfoRow label="Consommation" value={o.detail} />}
      {o.beneficiary && <InfoRow label="Cadeau pour" value={o.beneficiary} />}
      <InfoRow label="Carte" value={spacedCardNumber(o.cardNumber).slice(-9)} />
      <InfoRow label="Total" value={`${money(o.total)} FCFA`} strong />
    </div>
  ));
}

function EmptyOrders({ filter }: { filter: Filter }) {
  const nav = useNav();
  const action =
    filter === 'cards'
      ? { label: 'Commander ma ZenCard', run: () => nav.push(<OrderCardScreen />) }
      : filter === 'food'
        ? {
            label: 'Voir les restaurants',
            run: () => {
              const bonici = MockData.categories.find((c) => c.brand === 'bonici');
              if (bonici) openCategory(nav, bonici);
            },
          }
        : null;
  const text = {
    all: 'Aucune commande pour le moment.',
    products: 'Aucun achat de produit.',
    food: 'Aucune commande de repas ou de courses.',
    cards: 'Aucune commande de carte.',
  }[filter];
  return (
    <div style={{ flex: 1, padding: 24, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
      <span style={{ width: 110, height: 110, borderRadius: '50%', background: ZenColors.tint, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <MdReceiptLong size={52} color={ZenColors.blue} />
      </span>
      <div style={{ height: 16 }} />
      <div style={{ fontSize: 18, fontWeight: 800, color: ZenColors.ink }}>{text}</div>
      {action && (
        <>
          <div style={{ height: 16 }} />
          <PillButton label={action.label} onClick={action.run} />
        </>
      )}
    </div>
  );
}

export function OrdersScreen() {
  const state = useAppState();
  const nav = useNav();
  const ui = useUi();
  const inset = useShellInset();
  const [filter, setFilter] = useState<Filter>('all');
  const items = entries(state, nav, ui).filter((e) => filter === 'all' || e.kind === filter);
  return (
    <Scaffold
      barHeight={74}
      back={false}
      bar={
        <BrandBar subtitle="Mes commandes" onNotifications={() => nav.push(<NotificationsScreen />)} />
      }
      bodyStyle={{ overflow: 'hidden' }}
    >
      <div style={{ padding: '8px 16px 0' }}>
        <SectionHead title={`${items.length} commande${items.length > 1 ? 's' : ''}`} action="Rechercher" onAction={() => nav.push(<AllOrdersScreen />)} style={{ paddingBottom: 6 }} />
        <Chips options={filters} value={filter} onChange={setFilter} />
      </div>
      <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', display: 'flex', flexDirection: 'column', paddingBottom: items.length === 0 ? inset : 0 }}>
        {items.length === 0 ? (
          <EmptyOrders filter={filter} />
        ) : (
          <div style={{ padding: `6px 16px ${inset + 16}px`, display: 'flex', flexDirection: 'column', gap: 12 }}>
            {items.map((e) => (
              <EntryCard key={e.key} entry={e} />
            ))}
          </div>
        )}
      </div>
    </Scaffold>
  );
}

export function AllOrdersScreen() {
  const state = useAppState();
  const nav = useNav();
  const ui = useUi();
  const all = entries(state, nav, ui);
  return (
    <SearchScaffold title="Mes commandes">
      {(query) => {
        const items = all.filter((e) => e.search.toLowerCase().includes(query));
        if (items.length === 0) return <EmptyMessage>Aucune commande trouvée.</EmptyMessage>;
        return (
          <div style={{ padding: '8px 16px 20px', display: 'flex', flexDirection: 'column', gap: 12 }}>
            {items.map((e) => (
              <EntryCard key={e.key} entry={e} />
            ))}
          </div>
        );
      }}
    </SearchScaffold>
  );
}

function EntryCard({ entry }: { entry: Entry }) {
  return (
    <button type="button" className="tappable card" onClick={entry.open} style={{ width: '100%', textAlign: 'left', padding: 12, display: 'flex', alignItems: 'center' }}>
      <div style={{ width: 60, height: 60, flexShrink: 0, padding: 4, background: ZenColors.page, borderRadius: 16, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {entry.image}
      </div>
      <div style={{ width: 12 }} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div className="clamp-1" style={{ fontSize: 16.5, fontWeight: 800 }}>
          {entry.title}
        </div>
        {entry.lines.map((l, i) => (
          <div key={i} className="clamp-1" style={{ fontSize: 13.5, fontWeight: i === 0 ? 600 : 500, color: i === 0 ? ZenColors.blue : ZenColors.muted }}>
            {l}
          </div>
        ))}
        <div style={{ fontSize: 12.5, color: ZenColors.muted }}>{dateTimeLabel(entry.date)}</div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8, marginLeft: 8 }}>
        <StatusPill label={entry.status.label} tone={entry.status.tone} />
        <div style={{ fontSize: 15.5, fontWeight: 800, whiteSpace: 'nowrap' }}>{money(entry.amount)} F</div>
      </div>
    </button>
  );
}
