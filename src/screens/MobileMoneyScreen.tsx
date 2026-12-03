import { useEffect, useRef, useState } from 'react';
import { MdCheckCircle, MdErrorOutline, MdPhonelinkRing, MdTimerOff } from 'react-icons/md';

import * as MockData from '../data/mockData';
import type { PaymentMethod } from '../models';
import { useNav } from '../navigation';
import { useAppState, type AppState } from '../state/appState';
import { ZenColors } from '../theme';
import { useUi } from '../ui';
import { money } from '../utils/format';
import { BottomAction, ListTile } from '../widgets/common';
import { SheetTitle } from '../widgets/kit';
import { Scaffold } from '../widgets/scaffold';

const TIMEOUT_S = 180;

/** Simulation de l'opérateur : confirmé après quelques secondes, refusé pour
 * un numéro qui finit par 99 (pour essayer le cas d'échec). */
const SIM_CONFIRM_MS = 5_000;
const SIM_FAIL_MS = 4_000;

type Phase = 'waiting' | 'success' | 'failed' | 'expired';

export async function choosePaymentMethod(ui: ReturnType<typeof useUi>, state: AppState) {
  const picked = await ui.showSheet<PaymentMethod>((close) => (
    <div style={{ paddingBottom: 8 }}>
      <SheetTitle>Moyen de paiement</SheetTitle>
      {MockData.paymentMethods.map((m) => (
        <ListTile
          key={m.name}
          leading={<img src={m.logo} alt="" width={44} height={44} style={{ borderRadius: 8, objectFit: 'scale-down' }} />}
          title={m.name}
          subtitle={m.phone}
          trailing={m === state.paymentMethod ? <MdCheckCircle size={24} color={ZenColors.blue} /> : undefined}
          onClick={() => close(m)}
        />
      ))}
    </div>
  ));
  if (picked) state.setPaymentMethod(picked);
  return picked;
}

/** « Confirmez le paiement sur votre téléphone » : attend la validation
 * mobile money (3 min au plus). `onSuccess` enchaîne sur l'écran suivant. */
export function PendingPaymentScreen(props: {
  method: PaymentMethod;
  phone: string;
  amount: number;
  label: string;
  onSuccess: () => void;
}) {
  const state = useAppState();
  const nav = useNav();
  const [attempt, setAttempt] = useState(0);
  const [phase, setPhase] = useState<Phase>('waiting');
  const [left, setLeft] = useState(TIMEOUT_S);
  const done = useRef(false);

  useEffect(() => {
    setPhase('waiting');
    setLeft(TIMEOUT_S);
    const fails = props.phone.replace(/\D/g, '').endsWith('99');
    const result = window.setTimeout(
      () => {
        if (fails) {
          setPhase('failed');
          state.pushNotification('Paiement mobile money échoué', `${props.label} : paiement non confirmé.`);
        } else setPhase('success');
      },
      fails ? SIM_FAIL_MS : SIM_CONFIRM_MS,
    );
    const tick = window.setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => {
      window.clearTimeout(result);
      window.clearInterval(tick);
    };
    // Une nouvelle tentative relance la demande à l'opérateur.
  }, [attempt]);

  useEffect(() => {
    if (phase === 'waiting' && left === 0) setPhase('expired');
  }, [left, phase]);

  useEffect(() => {
    if (phase !== 'success' || done.current) return;
    done.current = true;
    // Laisse voir « Paiement confirmé » avant l'écran suivant.
    window.setTimeout(props.onSuccess, 1200);
  }, [phase]);

  const minutes = Math.floor(left / 60);
  const seconds = String(left % 60).padStart(2, '0');

  const content = {
    waiting: {
      icon: <MdPhonelinkRing size={84} color={ZenColors.blue} />,
      title: 'Confirmez le paiement sur votre téléphone',
      text: `Validez la demande ${props.method.name} reçue au ${props.phone} avec votre code secret.`,
    },
    success: {
      icon: <MdCheckCircle size={84} color={ZenColors.success} />,
      title: 'Paiement confirmé',
      text: 'Merci, votre paiement est reçu.',
    },
    failed: {
      icon: <MdErrorOutline size={84} color={ZenColors.danger} />,
      title: 'Paiement échoué',
      text: "L'opérateur n'a pas confirmé le paiement. Vérifiez votre solde mobile money puis réessayez.",
    },
    expired: {
      icon: <MdTimerOff size={84} color={ZenColors.danger} />,
      title: 'Délai dépassé',
      text: "La demande n'a pas été validée dans les 3 minutes.",
    },
  }[phase];

  const retry = phase === 'failed' || phase === 'expired';

  return (
    <Scaffold
      title="Paiement en attente"
      back={phase !== 'success'}
      bottom={retry ? <BottomAction label="Réessayer" onClick={() => setAttempt(attempt + 1)} /> : undefined}
    >
      <div style={{ flex: 1, padding: '24px 24px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
        {content.icon}
        <div style={{ height: 18 }} />
        <div style={{ fontSize: 22, fontWeight: 700 }}>{content.title}</div>
        <div style={{ height: 10 }} />
        <div style={{ fontSize: 15.5, color: ZenColors.inkSoft }}>{content.text}</div>
        <div style={{ height: 26 }} />
        <div style={{ width: '100%', background: ZenColors.tint, borderRadius: 16, padding: 16, display: 'flex', alignItems: 'center', gap: 14, textAlign: 'left' }}>
          <img src={props.method.logo} alt="" width={52} height={52} style={{ borderRadius: 10, objectFit: 'scale-down' }} />
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 16, fontWeight: 700 }}>{props.method.name}</div>
            <div style={{ fontSize: 14, fontWeight: 600, color: ZenColors.inkSoft }}>{props.label}</div>
          </div>
          <div style={{ fontSize: 19, fontWeight: 800, color: ZenColors.blue }}>{money(props.amount)} F</div>
        </div>
        {phase === 'waiting' && (
          <>
            <div style={{ height: 22 }} />
            <div style={{ fontSize: 30, fontWeight: 800, color: ZenColors.blue, fontVariantNumeric: 'tabular-nums' }}>
              {minutes}:{seconds}
            </div>
            <div style={{ fontSize: 14, color: '#6E6E6E' }}>Temps restant</div>
          </>
        )}
        {retry && (
          <>
            <div style={{ height: 14 }} />
            <button type="button" className="text-button" onClick={nav.pop}>
              Modifier le moyen de paiement
            </button>
          </>
        )}
      </div>
    </Scaffold>
  );
}
