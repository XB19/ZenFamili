import { MdAddCard, MdArrowRightAlt, MdCreditCardOff } from 'react-icons/md';

import { placeTitle, type CardOrder, type ZenCard } from '../models';
import { useNav } from '../navigation';
import { useAppState } from '../state/appState';
import { ZenColors } from '../theme';
import { useUi } from '../ui';
import { PrimaryButton, ZenFab } from '../widgets/common';
import { StatusPill } from '../widgets/kit';
import { BrandBar, Scaffold, useShellInset } from '../widgets/scaffold';
import { ZenCardView } from '../widgets/ZenCardView';
import { CardDetailsScreen } from './CardDetailsScreen';
import { cardOrderStatus, CardOrderTrackingScreen, OrderCardScreen } from './CardOrderScreens';
import { NotificationsScreen } from './NotificationsScreen';
import { openAddCard } from './PaymentSheets';

export function CardsScreen() {
  const { cards, pendingCardOrders } = useAppState();
  const nav = useNav();
  const ui = useUi();
  const inset = useShellInset();
  const empty = cards.length === 0 && pendingCardOrders.length === 0;
  return (
    <Scaffold
      barHeight={74}
      back={false}
      bar={
        <BrandBar subtitle="Mes cartes" onNotifications={() => nav.push(<NotificationsScreen />)} />
      }
      fab={empty ? undefined : <ZenFab icon={<MdAddCard size={24} />} label="Ajouter une carte" onClick={() => openAddCard(ui)} />}
    >
      {empty ? (
        <div style={{ flex: 1, padding: `24px 20px ${inset + 24}px`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
          <span style={{ width: 120, height: 120, borderRadius: '50%', background: ZenColors.tint, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <MdCreditCardOff size={58} color={ZenColors.blue} />
          </span>
          <div style={{ height: 18 }} />
          <div style={{ fontSize: 22, fontWeight: 800 }}>Vous n'avez pas encore de ZenCard</div>
          <div style={{ height: 6 }} />
          <div style={{ fontSize: 15.5, lineHeight: 1.45, color: ZenColors.muted }}>Commandez-la ici, ou ajoutez la carte que vous avez déjà.</div>
          <div style={{ height: 24 }} />
          <PrimaryButton label="Commander ma ZenCard" onClick={() => nav.push(<OrderCardScreen />)} />
          <div style={{ height: 10 }} />
          <button type="button" className="secondary-button" onClick={() => openAddCard(ui)}>
            Ajouter ma carte
          </button>
        </div>
      ) : (
        <div style={{ padding: `8px 16px ${inset + 90}px`, display: 'flex', flexDirection: 'column', gap: 18 }}>
          {pendingCardOrders.map((o) => (
            <PendingCard key={o.ref} order={o} />
          ))}
          {cards.map((card) => (
            <CardEntry key={card.id} card={card} />
          ))}
        </div>
      )}
    </Scaffold>
  );
}

/** Carte commandée, grisée tant qu'elle n'est pas retirée. */
function PendingCard({ order }: { order: CardOrder }) {
  const nav = useNav();
  const status = cardOrderStatus(order);
  const placeholder: ZenCard = {
    id: 0,
    number: '••••••••••••••••••••',
    owner: order.holderName,
    expiry: '--/--/----',
    balance: 0,
    fuelType: '',
    transactions: [],
    pin: '',
    pinAttempts: 0,
    blocked: false,
  };
  return (
    <button
      type="button"
      className="tappable"
      onClick={() => nav.push(<CardOrderTrackingScreen orderRef={order.ref} />)}
      style={{ position: 'relative', textAlign: 'left', borderRadius: 18, overflow: 'hidden', boxShadow: '0 12px 26px rgba(16,42,74,.12)' }}
      aria-label={`ZenCard en attente de retrait à ${placeTitle(order.pickup)}`}
    >
      <div style={{ filter: 'grayscale(1)', opacity: 0.45 }}>
        <ZenCardView card={placeholder} />
      </div>
      <div style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, padding: 16, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
        <div style={{ background: 'rgba(255,255,255,.96)', borderRadius: 16, padding: '12px 14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ flex: 1, fontSize: 16.5, fontWeight: 700 }}>En attente de retrait</span>
            <StatusPill label={status.label} tone={status.tone} />
          </div>
          <div style={{ fontSize: 14.5, color: ZenColors.inkSoft }}>{placeTitle(order.pickup)}</div>
        </div>
      </div>
    </button>
  );
}

function CardEntry({ card }: { card: ZenCard }) {
  const nav = useNav();
  const open = () => nav.push(<CardDetailsScreen card={card} />);
  return (
    <div className="tappable" style={{ cursor: 'pointer', borderRadius: 18, overflow: 'hidden', boxShadow: '0 12px 26px rgba(16,42,74,.16)' }} onClick={open}>
      <ZenCardView
        card={card}
        action={
          <button
            type="button"
            className="card-action"
            style={{ padding: '12px 24px', fontSize: 19 }}
            onClick={(e) => {
              e.stopPropagation();
              open();
            }}
          >
            Ouvrir
            <span style={{ width: 6 }} />
            <MdArrowRightAlt size={24} />
          </button>
        }
      />
    </div>
  );
}
