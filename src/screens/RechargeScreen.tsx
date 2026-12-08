import { useState } from 'react';
import { MdOutlinePin } from 'react-icons/md';

import * as Constants from '../data/constants';
import type { ZenCard } from '../models';
import { useNav } from '../navigation';
import { useAppState, useLiveCard } from '../state/appState';
import { ZenColors } from '../theme';
import { useUi } from '../ui';
import { money, spacedCardNumber } from '../utils/format';
import { ensureOnline } from '../utils/online';
import { BottomAction, Divider, ScaleDown, SectionTitle, ZenField } from '../widgets/common';
import { Scaffold } from '../widgets/scaffold';
import { ZenCardThumbnail } from '../widgets/ZenCardView';
import { choosePayment, PaymentSummary, PendingPaymentScreen } from './MobileMoneyScreen';

export function RechargeScreen({ card: initial }: { card: ZenCard }) {
  const card = useLiveCard(initial);
  const state = useAppState();
  const nav = useNav();
  const ui = useUi();
  const [amount, setAmount] = useState('');
  const value = parseInt(amount, 10) || 0;
  const payment = state.payment;

  const submit = () => {
    if (value <= 0) {
      ui.showMessage('Saisissez un montant.');
      return;
    }
    if (value < 500) {
      ui.showMessage('Recharge de 500 F minimum.');
      return;
    }
    if (!ensureOnline(ui)) return;
    nav.push(
      <PendingPaymentScreen
        payment={payment}
        amount={value}
        label="Recharge ZenCard"
        start={() => state.recharge(card, value, payment)}
        onSuccess={() => {
          nav.popN(2);
          ui.showMessage(`Paiement reçu : ${money(value)} XOF seront crédités sur votre ZenCard dans un instant.`);
          // La carte est créditée par le serveur à la confirmation du paiement.
          window.setTimeout(() => state.refreshCards().catch(() => undefined), 2500);
        }}
      />,
    );
  };

  return (
    <Scaffold title="Recharger Zencard" bottom={<BottomAction label="Valider" onClick={submit} />}>
      <div>
        <div style={{ background: ZenColors.tint, padding: '20px 12px', display: 'flex', alignItems: 'center' }}>
          <ZenCardThumbnail width={108} />
          <div style={{ width: 14 }} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <ScaleDown>
              <span style={{ fontSize: 15, fontWeight: 600 }}>No : {spacedCardNumber(card.number)}</span>
            </ScaleDown>
            <div style={{ fontSize: 28, fontWeight: 800 }}>{money(card.balance)} XOF</div>
            <ScaleDown>
              <span style={{ fontSize: 13, fontWeight: 600 }}>Propriétaire : {card.owner}</span>
            </ScaleDown>
          </div>
        </div>
        <div style={{ padding: '20px 14px 16px' }}>
          <SectionTitle>Moyen de paiement</SectionTitle>
          <div style={{ height: 12 }} />
          <PaymentSummary choice={payment} onChange={() => choosePayment(nav, state)} />
          <div style={{ height: 24 }} />
          <SectionTitle>Entrer le montant</SectionTitle>
          <div style={{ height: 10 }} />
          <ZenField
            hint="Montant"
            value={amount}
            onChange={setAmount}
            digitsOnly
            icon={<MdOutlinePin size={24} color={ZenColors.blue} />}
            onClear={() => setAmount('')}
            textStyle={{ fontSize: 17, fontWeight: 700 }}
          />
          <div style={{ height: 18 }} />
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <Divider style={{ flex: 1, margin: '0 8px 0 20px' }} />
            <span style={{ fontSize: 16, fontWeight: 600 }}>OU</span>
            <Divider style={{ flex: 1, margin: '0 20px 0 8px' }} />
          </div>
          <div style={{ height: 18 }} />
          <SectionTitle>Selectionner un montant</SectionTitle>
          <div style={{ height: 12 }} />
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', columnGap: 16, rowGap: 12 }}>
            {Constants.presetAmounts.map((a) => {
              const selected = a === value;
              return (
                <button
                  key={a}
                  type="button"
                  onClick={() => setAmount(String(a))}
                  style={{
                    height: 46,
                    borderRadius: 999,
                    border: `1px solid ${selected ? ZenColors.blue : ZenColors.grey}`,
                    background: selected ? ZenColors.blue : '#fff',
                    color: selected ? '#fff' : ZenColors.ink,
                    fontSize: 16,
                    fontWeight: 700,
                  }}
                >
                  {money(a)}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </Scaffold>
  );
}
