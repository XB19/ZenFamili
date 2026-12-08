import { useEffect, useState } from 'react';
import { MdChatBubbleOutline, MdCreditCard, MdNotificationsNone, MdQrCode2, MdReceiptLong } from 'react-icons/md';

import type { AppNotification, NotificationTarget } from '../models';
import { useNav } from '../navigation';
import { useAppState } from '../state/appState';
import { ZenColors } from '../theme';
import { dateTimeLabel } from '../utils/format';
import { EmptyMessage } from '../widgets/common';
import { Scaffold } from '../widgets/scaffold';
import { CardOrderTrackingScreen } from './CardOrderScreens';
import { ConversationScreen, FoodOrderTrackingScreen } from './FoodOrderScreens';
import { TransactionsScreen } from './HistoryScreens';

const icons: Record<NotificationTarget['kind'], typeof MdReceiptLong> = {
  cardOrder: MdCreditCard,
  foodOrder: MdReceiptLong,
  chat: MdChatBubbleOutline,
  history: MdQrCode2,
};

export function NotificationsScreen() {
  const state = useAppState();
  const nav = useNav();
  // Garde en évidence les notifications non lues à l'ouverture de l'écran.
  const [unread] = useState(() => new Set(state.notifications.filter((n) => !n.read).map((n) => n.id)));
  useEffect(() => {
    state.markNotificationsRead();
  }, [state]);

  const open = (n: AppNotification) => {
    const t = n.target;
    if (!t) return;
    if (t.kind === 'cardOrder') nav.push(<CardOrderTrackingScreen orderRef={t.ref} />);
    else if (t.kind === 'foodOrder') nav.push(<FoodOrderTrackingScreen orderRef={t.ref} />);
    else if (t.kind === 'chat') nav.push(<ConversationScreen orderRef={t.ref} />);
    else if (state.primaryCard) nav.push(<TransactionsScreen card={state.primaryCard} />);
  };

  return (
    <Scaffold title="Notifications">
      {state.notifications.length === 0 ? (
        <EmptyMessage>Aucune notification.</EmptyMessage>
      ) : (
        <div style={{ padding: '4px 16px 20px', display: 'flex', flexDirection: 'column', gap: 10 }}>
          {state.notifications.map((n) => {
            const Icon = n.target ? icons[n.target.kind] : MdNotificationsNone;
            const fresh = unread.has(n.id);
            return (
              <button
                key={n.id}
                type="button"
                className="tappable card"
                onClick={() => open(n)}
                style={{
                  width: '100%',
                  padding: 14,
                  display: 'flex',
                  gap: 14,
                  textAlign: 'left',
                  borderColor: fresh ? '#B9D6EE' : undefined,
                  background: fresh ? '#F4F9FE' : undefined,
                }}
              >
                <span className="icon-chip" style={{ position: 'relative' }}>
                  <Icon size={22} />
                  {fresh && <span className="badge-dot" style={{ top: -3, right: -3 }} />}
                </span>
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ display: 'block', fontSize: 16, fontWeight: 800 }}>{n.title}</span>
                  <span style={{ display: 'block', fontSize: 14.5, lineHeight: 1.4, color: ZenColors.inkSoft, marginTop: 2 }}>{n.body}</span>
                  <span style={{ display: 'block', fontSize: 12.5, color: ZenColors.muted, marginTop: 4 }}>{dateTimeLabel(n.date)}</span>
                </span>
              </button>
            );
          })}
        </div>
      )}
    </Scaffold>
  );
}
