import { QRCodeCanvas } from 'qrcode.react';
import { useEffect, useState, type ReactNode } from 'react';
import { MdBadge, MdCheckCircle, MdOutlineInfo, MdPersonOutline } from 'react-icons/md';

import { errorMessage } from '../api/client';
import * as Constants from '../data/constants';
import { hoursLabel, placeTitle, type CardOrder, type CardOrderStatus, type CardType, type Place } from '../models';
import { useNav } from '../navigation';
import { appState, useAppState } from '../state/appState';
import { ZenColors } from '../theme';
import { useUi } from '../ui';
import { money } from '../utils/format';
import { kmLabel } from '../utils/geo';
import { ensureOnline } from '../utils/online';
import { BottomAction, confirmDialog, ZenField } from '../widgets/common';
import { fullPhone, InfoRow, Panel, PhoneField, PHONE_LENGTH, Radio, SelectField, StatusPill, StepTimeline, type Tone } from '../widgets/kit';
import { Scaffold } from '../widgets/scaffold';
import { ZenCardThumbnail } from '../widgets/ZenCardView';
import { choosePayment, PaymentSummary, PendingPaymentScreen } from './MobileMoneyScreen';
import { MapToggle, PlaceActions, PlaceDetails, PlaceRow, PlacesMap } from './PlaceViews';

const STEP_COUNT = 4;

interface Draft {
  type?: CardType;
  holderName?: string;
  holderDial?: string;
  holderPhone?: string;
  idType?: string;
  idNumber?: string;
  pickup?: Place;
}

function StepHeader({ step, title }: { step: number; title: string }) {
  return (
    <div style={{ padding: '4px 16px 14px' }}>
      <div style={{ display: 'flex', gap: 6 }}>
        {Array.from({ length: STEP_COUNT }, (_, i) => (
          <span key={i} style={{ flex: 1, height: 5, borderRadius: 3, background: i < step ? ZenColors.blue : '#DCE4EC' }} />
        ))}
      </div>
      <div style={{ height: 12 }} />
      <div style={{ fontSize: 13.5, fontWeight: 600, color: '#6E6E6E' }}>
        Étape {step} sur {STEP_COUNT}
      </div>
      <div style={{ fontSize: 22, fontWeight: 700 }}>{title}</div>
    </div>
  );
}

/** 1. Choix de la carte. */
export function OrderCardScreen() {
  const state = useAppState();
  const nav = useNav();
  const ui = useUi();
  const [picked, setPicked] = useState<CardType | undefined>();
  const [error, setError] = useState<string | null>(null);
  const type = picked ?? state.cardTypes[0];
  // Types et prix du Station Manager, relus à chaque commande.
  useEffect(() => {
    appState.loadCardTypes().catch((e) => setError(errorMessage(e)));
  }, []);
  const next = () => {
    if (!type) {
      ui.showMessage(error ?? 'Types de carte en cours de chargement…');
      return;
    }
    if (state.pendingCardOrders.length > 0) {
      ui.showMessage('Vous avez déjà une carte commandée en cours.');
      return;
    }
    nav.push(<HolderScreen draft={{ type }} />);
  };
  return (
    <Scaffold title="Commander une ZenCard" background={ZenColors.page} bottom={<BottomAction label="Continuer" onClick={next} />}>
      <StepHeader step={1} title="Choisissez votre carte" />
      <div style={{ padding: '0 14px 16px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        {state.cardTypes.length === 0 && (
          <div style={{ padding: 16, textAlign: 'center', color: error ? ZenColors.danger : ZenColors.inkSoft }}>{error ?? 'Chargement des cartes…'}</div>
        )}
        {state.cardTypes.map((t) => {
          const selected = t.id === type?.id;
          return (
            <button
              key={t.id}
              type="button"
              role="radio"
              aria-checked={selected}
              className="tappable"
              onClick={() => setPicked(t)}
              style={{
                textAlign: 'left',
                background: '#fff',
                borderRadius: 18,
                padding: 16,
                border: `2px solid ${selected ? ZenColors.blue : '#E1E6EB'}`,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <ZenCardThumbnail width={92} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 18, fontWeight: 700 }}>{t.name}</div>
                  <div style={{ fontSize: 20, fontWeight: 800, color: ZenColors.blue }}>{money(t.price)} F</div>
                  {t.deposit > 0 && (
                    <div style={{ fontSize: 13.5, fontWeight: 600, color: ZenColors.inkSoft }}>
                      + dépôt de {money(t.deposit)} F crédités sur la carte
                    </div>
                  )}
                </div>
                <Radio checked={selected} />
              </div>
              <div style={{ height: 10 }} />
              {t.perks.map((perk) => (
                <div key={perk} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '3px 0', fontSize: 14.5 }}>
                  <MdCheckCircle size={18} color={ZenColors.green} style={{ flexShrink: 0 }} />
                  {perk}
                </div>
              ))}
            </button>
          );
        })}
      </div>
    </Scaffold>
  );
}

/** 2. Titulaire. */
function HolderScreen({ draft }: { draft: Draft }) {
  const state = useAppState();
  const nav = useNav();
  const account = state.account;
  const [name, setName] = useState(state.userName);
  const [dial, setDial] = useState(account?.dial ?? '+228');
  const [phone, setPhone] = useState(account?.phone ?? '');
  const [idType, setIdType] = useState('');
  const [idNumber, setIdNumber] = useState('');
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});

  const next = () => {
    const e = {
      name: name.trim().length < 3 ? 'Nom à imprimer sur la carte' : undefined,
      phone: phone.length !== PHONE_LENGTH ? 'Numéro de téléphone invalide' : undefined,
      idType: idType === '' ? 'Choisissez le type de pièce' : undefined,
      idNumber: idNumber.trim().length < 4 ? 'Numéro de pièce invalide' : undefined,
    };
    setErrors(e);
    if (Object.values(e).some(Boolean)) return;
    nav.push(
      <PickupScreen
        draft={{ ...draft, holderName: name.trim().toUpperCase(), holderDial: dial, holderPhone: phone, idType, idNumber: idNumber.trim() }}
      />,
    );
  };

  return (
    <Scaffold title="Commander une ZenCard" background={ZenColors.page} bottom={<BottomAction label="Continuer" onClick={next} />}>
      <StepHeader step={2} title="Titulaire de la carte" />
      <div style={{ padding: '0 14px 16px', display: 'flex', flexDirection: 'column', gap: 14 }}>
        <ZenField
          hint="Nom sur la carte"
          value={name}
          onChange={setName}
          icon={<MdPersonOutline size={24} />}
          error={errors.name}
          autoComplete="name"
        />
        <PhoneField dial={dial} phone={phone} onDial={setDial} onPhone={setPhone} error={errors.phone} />
        <SelectField
          label="Type de pièce d'identité"
          value={idType}
          options={Constants.idTypes.map((t) => ({ value: t, label: t }))}
          onChange={setIdType}
          error={errors.idType}
        />
        <ZenField hint="Numéro de la pièce" value={idNumber} onChange={setIdNumber} icon={<MdBadge size={24} />} error={errors.idNumber} />
        <div style={{ display: 'flex', gap: 8, fontSize: 14, color: ZenColors.inkSoft }}>
          <MdOutlineInfo size={20} color={ZenColors.blue} style={{ flexShrink: 0 }} />
          Cette pièce sera demandée au retrait de la carte.
        </div>
      </div>
    </Scaffold>
  );
}

/** 3. Point de retrait : Oasis et points de vente qui remettent les cartes. */
function PickupScreen({ draft }: { draft: Draft }) {
  const nav = useNav();
  const ui = useUi();
  const points = appState.places.filter((p) => p.cardPickup);
  const [selected, setSelected] = useState<Place | null>(null);
  const [map, setMap] = useState(false);
  const next = () => {
    if (!selected) {
      ui.showMessage('Choisissez un point de retrait.');
      return;
    }
    nav.push(<CardOrderRecapScreen draft={{ ...draft, pickup: selected }} />);
  };
  return (
    <Scaffold title="Commander une ZenCard" bottom={<BottomAction label="Continuer" onClick={next} />} bodyStyle={{ overflow: 'hidden' }}>
      <StepHeader step={3} title="Point de retrait" />
      <div style={{ padding: '0 6px 6px 16px', display: 'flex', alignItems: 'center' }}>
        <span style={{ flex: 1, fontSize: 14.5, color: ZenColors.inkSoft }}>Triés du plus proche au plus loin</span>
        <MapToggle map={map} onChange={setMap} />
      </div>
      {map ? (
        <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
          <PlacesMap places={points} onSelect={setSelected} style={{ flex: 1, minHeight: 0 }} />
          {selected && (
            <div style={{ padding: 14, borderTop: `1px solid ${ZenColors.divider}` }}>
              <PlaceDetails place={selected} />
            </div>
          )}
        </div>
      ) : (
        <div style={{ flex: 1, minHeight: 0, overflowY: 'auto' }}>
          {points.map((p) => (
            <PlaceRow
              key={p.id}
              place={p}
              selected={selected?.id === p.id}
              onClick={() => setSelected(p)}
              trailing={<span style={{ marginLeft: 10 }}><Radio checked={selected?.id === p.id} /></span>}
            />
          ))}
        </div>
      )}
    </Scaffold>
  );
}

/** 4. Récapitulatif et paiement mobile money. */
function CardOrderRecapScreen({ draft }: { draft: Draft }) {
  const state = useAppState();
  const nav = useNav();
  const ui = useUi();
  const payment = state.payment;
  const type = draft.type!;
  const pickup = draft.pickup!;
  const total = type.price + type.deposit;

  const pay = () => {
    if (!ensureOnline(ui)) return;
    if (payment.method.kind === 'mobile' && payment.phone.length !== PHONE_LENGTH) {
      ui.showMessage('Choisissez le numéro qui paie.');
      choosePayment(nav, state);
      return;
    }
    // Première tentative : la commande est créée avec son paiement ; ensuite, nouveau paiement de la même commande.
    let order: { orderId: number; ref: string } | null = null;
    const start = async () => {
      if (order) return state.payCardOrder(order.orderId, payment);
      const created = await state.placeCardOrder({
        type,
        holderName: draft.holderName!,
        holderPhone: fullPhone(draft.holderDial!, draft.holderPhone!),
        idType: draft.idType!,
        idNumber: draft.idNumber!,
        pickup,
        payment,
      });
      order = created;
      return created.paymentId;
    };
    nav.push(
      <PendingPaymentScreen
        payment={payment}
        amount={total}
        label={type.name}
        start={start}
        onSuccess={async () => {
          await state.reloadCardOrders().catch(() => undefined);
          if (order) nav.popToRootAndPush(<CardOrderTrackingScreen orderRef={order.ref} />);
        }}
      />,
    );
  };

  return (
    <Scaffold title="Commander une ZenCard" background={ZenColors.page} bottom={<BottomAction label={`Payer ${money(total)} F`} onClick={pay} />}>
      <StepHeader step={4} title="Récapitulatif et paiement" />
      <div style={{ padding: '0 14px 16px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <Panel title="Carte">
          <InfoRow label={type.name} value={`${money(type.price)} F`} />
          {type.deposit > 0 && <InfoRow label="Dépôt crédité sur la carte" value={`${money(type.deposit)} F`} />}
          <InfoRow label="Total" value={`${money(total)} F`} strong color={ZenColors.blue} />
        </Panel>
        <Panel title="Titulaire">
          <InfoRow label="Nom" value={draft.holderName} />
          <InfoRow label="Téléphone" value={fullPhone(draft.holderDial!, draft.holderPhone!)} />
          <InfoRow label={draft.idType} value={draft.idNumber} />
        </Panel>
        <Panel title="Point de retrait">
          <div style={{ fontSize: 16, fontWeight: 700 }}>{placeTitle(pickup)}</div>
          <div style={{ fontSize: 14.5, color: ZenColors.inkSoft }}>
            {pickup.address} · {kmLabel(pickup.distanceKm)} · {hoursLabel(pickup)}
          </div>
        </Panel>
        <Panel title="Moyen de paiement">
          <PaymentSummary choice={payment} onChange={() => choosePayment(nav, state)} />
        </Panel>
      </div>
    </Scaffold>
  );
}

// ---------- Suivi ----------

const cardSteps: { status: CardOrderStatus; label: string }[] = [
  { status: 'paid', label: 'Payée' },
  { status: 'preparing', label: 'En préparation' },
  { status: 'ready', label: 'Prête au retrait' },
  { status: 'withdrawn', label: 'Retirée' },
];

export function cardOrderStatus(order: CardOrder): { label: string; tone: Tone } {
  switch (order.status) {
    case 'unpaid':
      return { label: 'À payer', tone: 'orange' };
    case 'paid':
      return { label: 'Payée', tone: 'blue' };
    case 'preparing':
      return { label: 'En préparation', tone: 'orange' };
    case 'ready':
      return { label: 'Prête au retrait', tone: 'green' };
    case 'withdrawn':
      return { label: 'Retirée', tone: 'grey' };
    case 'cancelled':
      return { label: 'Annulée', tone: 'red' };
  }
}

/** Phrase courte pour les encarts de l'Accueil et de Cartes. */
export function cardOrderHeadline(order: CardOrder) {
  const where = placeTitle(order.pickup);
  switch (order.status) {
    case 'ready':
      return `Prête au retrait à ${where}`;
    case 'preparing':
      return `En préparation pour ${where}`;
    default:
      return `Commandée, retrait à ${where}`;
  }
}

export function CardOrderTrackingScreen({ orderRef }: { orderRef: string }) {
  const state = useAppState();
  const ui = useUi();
  const order = state.findCardOrder(orderRef);
  if (!order) return <Scaffold title="Commande de carte" />;
  const status = cardOrderStatus(order);
  const reached = cardSteps.findIndex((s) => s.status === order.status) + 1;

  const cancel = async () => {
    const ok = await confirmDialog(ui, {
      title: 'Annuler la commande',
      message: `Votre carte ne sera pas préparée et ${money(order.total)} F seront remboursés via ${order.paidWith} (${order.paidFrom}).`,
      action: 'Annuler la commande',
      destructive: true,
    });
    if (!ok) return;
    try {
      await state.cancelCardOrder(order);
      ui.showMessage('Commande annulée. Remboursement en cours.');
    } catch (e) {
      ui.showMessage(errorMessage(e));
    }
  };

  return (
    <Scaffold
      title="Commande de carte"
      background={ZenColors.page}
      bottom={
        order.status === 'paid' ? (
          <div className="bottom-action">
            <button type="button" className="secondary-button" style={{ borderColor: ZenColors.danger, color: ZenColors.danger }} onClick={cancel}>
              Annuler la commande
            </button>
          </div>
        ) : undefined
      }
    >
      <div style={{ padding: '6px 14px 20px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <Panel>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <ZenCardThumbnail width={80} />
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 17, fontWeight: 700 }}>{order.type.name}</div>
              <div style={{ fontSize: 13.5, color: '#6E6E6E' }}>Réf. {order.ref}</div>
            </div>
            <StatusPill label={status.label} tone={status.tone} />
          </div>
        </Panel>

        {order.status === 'cancelled' ? (
          <Panel>
            <div style={{ fontSize: 16, fontWeight: 700, color: ZenColors.danger }}>Commande annulée</div>
            <div style={{ fontSize: 14.5, marginTop: 4 }}>
              {money(order.total)} F remboursés via {order.paidWith} ({order.paidFrom}).
            </div>
          </Panel>
        ) : (
          <Panel>
            <StepTimeline steps={cardSteps.map((s) => ({ label: s.label, date: order.history[s.status] }))} reached={reached} />
          </Panel>
        )}

        {order.status === 'ready' && (
          <Panel style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 15, fontWeight: 600, color: ZenColors.inkSoft }}>Code de retrait</div>
            <div style={{ fontSize: 36, fontWeight: 800, letterSpacing: 8, color: ZenColors.blue }}>{order.withdrawCode}</div>
            <div style={{ height: 10 }} />
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <QRCodeCanvas value={order.withdrawQr ?? `zenfamili://retrait/${order.ref}/${order.withdrawCode}`} size={180} marginSize={2} />
            </div>
            <div style={{ height: 10 }} />
            <div style={{ fontSize: 14.5 }}>
              Présentez ce code au comptoir avec votre {order.idType.toLowerCase()} n° {order.idNumber}.
            </div>
          </Panel>
        )}

        {order.status === 'withdrawn' && (
          <Panel>
            <div style={{ fontSize: 15.5 }}>Votre carte est liée à votre compte : retrouvez-la dans l'onglet Cartes.</div>
          </Panel>
        )}

        <Panel title="Point de retrait">
          <PlaceDetails place={order.pickup} />
          <div style={{ height: 14 }} />
          <PlaceActions place={order.pickup} />
        </Panel>

        <Panel title="Détails">
          <InfoRow label="Titulaire" value={order.holderName} />
          <InfoRow label="Téléphone" value={order.holderPhone} />
          <InfoRow label="Payé avec" value={`${order.paidWith}, ${order.paidFrom}`} />
          <InfoRow label="Montant" value={`${money(order.total)} F`} strong />
        </Panel>
      </div>
    </Scaffold>
  );
}

/** Encart d'une commande de carte en cours (Accueil). */
export function CardOrderBanner({ order, children }: { order: CardOrder; children?: ReactNode }) {
  const nav = useNav();
  const status = cardOrderStatus(order);
  return (
    <button
      type="button"
      className="tappable"
      onClick={() => nav.push(<CardOrderTrackingScreen orderRef={order.ref} />)}
      style={{ width: '100%', textAlign: 'left', background: ZenColors.tint, borderRadius: 18, padding: 14, display: 'flex', alignItems: 'center', gap: 14 }}
    >
      <ZenCardThumbnail width={78} />
      <span style={{ flex: 1, minWidth: 0 }}>
        <StatusPill label={status.label} tone={status.tone} />
        <span style={{ display: 'block', marginTop: 6, fontSize: 15.5, fontWeight: 700, color: ZenColors.ink }}>{cardOrderHeadline(order)}</span>
        {children}
      </span>
    </button>
  );
}
