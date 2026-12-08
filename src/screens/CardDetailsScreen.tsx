import { QRCodeCanvas } from 'qrcode.react';
import type { ComponentType, ReactNode } from 'react';
import {
  MdCurrencyExchange,
  MdDeleteOutline,
  MdOutlineAccountBalanceWallet,
  MdOutlineCalendarMonth,
  MdOutlineSavings,
  MdOutlineSendToMobile,
  MdOutlineSettings,
  MdOutlineShare,
  MdOutlineStars,
  MdRefresh,
} from 'react-icons/md';

import { errorMessage } from '../api/client';
import type { ZenCard } from '../models';
import { useNav } from '../navigation';
import { useAppState, useLiveCard } from '../state/appState';
import { ZenColors } from '../theme';
import { useUi } from '../ui';
import { spacedCardNumber } from '../utils/format';
import { confirmDialog, IconButton } from '../widgets/common';
import { Scaffold } from '../widgets/scaffold';
import { ZenCardView } from '../widgets/ZenCardView';
import { FuelTypeScreen } from './FuelTypeScreen';
import { ConversionsScreen, MonthlyRecapScreen, RechargesScreen, TransactionsScreen } from './HistoryScreens';
import { RechargeScreen } from './RechargeScreen';
import { TransferScreen } from './TransferScreen';

export function CardDetailsScreen({ card: initial }: { card: ZenCard }) {
  const card = useLiveCard(initial);
  const state = useAppState();
  const nav = useNav();
  const ui = useUi();
  const push = (screen: ReactNode) => nav.push(screen);

  const showQr = () =>
    ui.showDialog((close) => (
      <>
        <h2 className="dialog-title" style={{ textAlign: 'center' }}>
          QR Code ZenCard
        </h2>
        <div className="dialog-content" style={{ display: 'flex', justifyContent: 'center' }}>
          <QRCodeCanvas value={card.number} size={240} marginSize={2} />
        </div>
        <div className="dialog-actions">
          <button type="button" className="text-button" onClick={() => close()}>
            Fermer
          </button>
        </div>
      </>
    ));

  const share = async () => {
    const text = `Mon numéro ZenCard : ${spacedCardNumber(card.number)}`;
    if (navigator.share) {
      try {
        await navigator.share({ text });
      } catch {
        // Partage annulé par l'utilisateur.
      }
      return;
    }
    await navigator.clipboard?.writeText(text);
    ui.showMessage('Numéro copié dans le presse-papiers.');
  };

  const remove = async () => {
    const confirmed = await confirmDialog(ui, {
      title: 'Supprimer la ZenCard',
      message: 'Cette carte sera retirée de votre compte ZenFamili.',
      action: 'Supprimer',
      destructive: true,
    });
    if (!confirmed) return;
    try {
      await state.removeCard(card);
    } catch (e) {
      ui.showMessage(errorMessage(e));
      return;
    }
    nav.pop();
  };

  return (
    <Scaffold
      background={ZenColors.page}
      title="Détails de la carte"
      actions={
        <>
          <IconButton label="Actualiser" onClick={() => ui.showMessage('Votre carte est à jour.')}>
            <span
              style={{
                width: 30,
                height: 30,
                borderRadius: '50%',
                background: '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <MdRefresh size={20} color={ZenColors.blue} />
            </span>
          </IconButton>
          <div style={{ width: 4 }} />
        </>
      }
    >
      <div style={{ padding: '4px 8px 24px' }}>
        <ZenCardView
          card={card}
          showBalance
          action={
            <button type="button" className="card-action" style={{ padding: '18px 30px', fontSize: 20 }} onClick={showQr}>
              Afficher QR
            </button>
          }
        />
        <div style={{ height: 22 }} />
        <MenuTile icon={MdOutlineAccountBalanceWallet} label="Recharger la ZenCard" onClick={() => push(<RechargeScreen card={card} />)} />
        <MenuTile icon={MdOutlineSendToMobile} label="Transférer crédit Zencard" onClick={() => push(<TransferScreen card={card} />)} />
        <MenuTile icon={MdCurrencyExchange} label="Transactions de la ZenCard" onClick={() => push(<TransactionsScreen card={card} />)} />
        <MenuTile icon={MdOutlineCalendarMonth} label="Récap mensuel des transactions" onClick={() => push(<MonthlyRecapScreen card={card} />)} />
        <MenuTile icon={MdOutlineSavings} label="Historique des recharges" onClick={() => push(<RechargesScreen card={card} />)} />
        <MenuTile icon={MdOutlineStars} label="Historique de conversions de points" onClick={() => push(<ConversionsScreen />)} />
        <MenuTile icon={MdOutlineSettings} label="Définir le type de carburant" onClick={() => push(<FuelTypeScreen card={card} />)} />
        <MenuTile icon={MdOutlineShare} label="Partager le numero de la ZenCard" onClick={share} />
        <MenuTile icon={MdDeleteOutline} label="Supprimer la ZenCard" danger onClick={remove} />
      </div>
    </Scaffold>
  );
}

function MenuTile(props: {
  icon: ComponentType<{ size?: number; color?: string }>;
  label: string;
  onClick: () => void;
  danger?: boolean;
}) {
  const { icon: Icon, danger } = props;
  const color = danger ? ZenColors.danger : ZenColors.blue;
  return (
    <button
      type="button"
      className="tappable"
      onClick={props.onClick}
      style={{
        width: '100%',
        marginBottom: 12,
        padding: '22px 24px',
        borderRadius: 8,
        background: danger ? ZenColors.dangerTint : ZenColors.menuTile,
        display: 'flex',
        alignItems: 'center',
        textAlign: 'left',
      }}
    >
      <span
        style={{
          width: 42,
          height: 42,
          flexShrink: 0,
          borderRadius: '50%',
          background: '#fff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icon size={24} color={color} />
      </span>
      <span style={{ width: 16 }} />
      <span style={{ flex: 1, fontSize: 18, fontWeight: 600, color }}>{props.label}</span>
    </button>
  );
}
