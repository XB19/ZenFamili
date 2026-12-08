import { useEffect, useRef, useState } from 'react';
import { MdCheckCircle, MdCreditCard, MdErrorOutline, MdEvent, MdLockOutline, MdPhonelinkRing, MdTimerOff } from 'react-icons/md';

import { errorMessage } from '../api/client';
import * as Constants from '../data/constants';
import type { PaymentChoice, PaymentMethod } from '../models';
import { useNav } from '../navigation';
import { useAppState, type AppState } from '../state/appState';
import { softShadow, ZenColors } from '../theme';
import { money } from '../utils/format';
import { BottomAction, ZenField } from '../widgets/common';
import { fullPhone, PhoneField, PHONE_LENGTH } from '../widgets/kit';
import { Scaffold } from '../widgets/scaffold';

type Nav = ReturnType<typeof useNav>;

const TIMEOUT_S = 180;

/** Intervalle de lecture de l'état du paiement (`GET /api/payments/{id}`). */
const POLL_MS = 1_500;

type Phase = 'waiting' | 'success' | 'failed' | 'expired';

/** Logo d'un moyen de paiement ; pastille dessinée quand on n'a pas d'image. */
export function PaymentLogo({ method, size = 52 }: { method: PaymentMethod; size?: number }) {
  if (method.logo) {
    return <img src={method.logo} alt="" width={size} height={size} style={{ borderRadius: size * 0.22, objectFit: 'cover', flexShrink: 0 }} />;
  }
  if (method.kind === 'card') {
    return (
      <span
        aria-hidden
        style={{
          width: size,
          height: size,
          flexShrink: 0,
          borderRadius: size * 0.22,
          background: '#fff',
          border: `1px solid ${ZenColors.line}`,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <span style={{ fontSize: size * 0.27, fontWeight: 800, fontStyle: 'italic', color: '#1A1F71', lineHeight: 1 }}>VISA</span>
        <span style={{ display: 'flex', marginTop: size * 0.06 }}>
          <span style={{ width: size * 0.26, height: size * 0.26, borderRadius: '50%', background: '#EB001B' }} />
          <span style={{ width: size * 0.26, height: size * 0.26, borderRadius: '50%', background: '#F79E1B', marginLeft: -size * 0.1, opacity: 0.9 }} />
        </span>
      </span>
    );
  }
  return (
    <span
      aria-hidden
      style={{
        width: size,
        height: size,
        flexShrink: 0,
        borderRadius: size * 0.22,
        background: method.badge?.background ?? 'linear-gradient(135deg, #1AA3E8, #0072BC)',
        color: method.badge?.color ?? '#F4E04D',
        fontSize: method.badge ? size * 0.34 : size * 0.5,
        fontWeight: 800,
        fontStyle: 'italic',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {method.badge?.text ?? method.short.charAt(0)}
    </span>
  );
}

/** Compte qui paie, en clair : « +228 90 00 00 01 » ou « Carte •••• 4242 ». */
export const payerLabel = (c: PaymentChoice) => (c.method.kind === 'card' ? `Carte •••• ${c.cardLast4 ?? ''}` : fullPhone(c.dial, c.phone));

/** Ouvre « Choisir un moyen de paiement » ; résout avec le choix validé
 * (et le retient pour les prochains paiements). */
export function choosePayment(nav: Nav, state: AppState) {
  return new Promise<PaymentChoice>((resolve) => {
    nav.push(
      <PaymentMethodScreen
        initial={state.payment}
        account={state.account ? { dial: state.account.dial, phone: state.account.phone } : null}
        onDone={(choice) => {
          state.setPayment(choice);
          resolve(choice);
        }}
      />,
    );
  });
}

/** Encart « Moyen de paiement » des écrans de paiement : logo, nom, compte qui paie, Modifier. */
export function PaymentSummary({ choice, onChange }: { choice: PaymentChoice; onChange: () => void }) {
  return (
    <button
      type="button"
      className="tappable card"
      onClick={onChange}
      style={{ width: '100%', padding: 12, display: 'flex', alignItems: 'center', gap: 12, textAlign: 'left' }}
    >
      <PaymentLogo method={choice.method} size={50} />
      <span style={{ flex: 1, minWidth: 0 }}>
        <span className="clamp-1" style={{ display: 'block', fontSize: 16.5, fontWeight: 800, color: ZenColors.ink }}>
          {choice.method.name}
        </span>
        <span className="clamp-1" style={{ display: 'block', fontSize: 14.5, fontWeight: 600, color: ZenColors.muted }}>
          {choice.method.kind === 'card' ? payerLabel(choice) : `Débité sur le ${payerLabel(choice)}`}
        </span>
      </span>
      <span style={{ fontSize: 14.5, fontWeight: 800, color: ZenColors.blue, padding: '8px 12px', borderRadius: 999, background: ZenColors.tint }}>Modifier</span>
    </button>
  );
}

/** Choix du moyen de paiement (Mixx, Flooz, Coris, Visa, Ecobank) puis du numéro qui paie :
 * celui du compte par défaut, ou n'importe quel autre (un proche peut payer). */
function PaymentMethodScreen(props: {
  initial: PaymentChoice;
  account: { dial: string; phone: string } | null;
  onDone: (choice: PaymentChoice) => void;
}) {
  const nav = useNav();
  const [method, setMethod] = useState<PaymentMethod>(props.initial.method);
  const [dial, setDial] = useState(props.initial.dial);
  const [phone, setPhone] = useState(props.initial.phone);
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const own = props.account;
  const isOwn = !!own && own.dial === dial && own.phone === phone;

  const validate = () => {
    const e: Record<string, string> = {};
    if (method.kind === 'mobile') {
      if (phone.length !== PHONE_LENGTH) e.phone = `Le numéro comporte ${PHONE_LENGTH} chiffres.`;
    } else {
      if (cardNumber.length < 16) e.card = 'Numéro de carte incomplet (16 chiffres).';
      const mm = parseInt(expiry.slice(0, 2), 10);
      if (expiry.length !== 4 || !(mm >= 1 && mm <= 12)) e.expiry = 'Date au format MM/AA.';
      if (cvv.length !== 3) e.cvv = '3 chiffres au dos.';
    }
    setErrors(e);
    if (Object.keys(e).length > 0) return;
    props.onDone(method.kind === 'mobile' ? { method, dial, phone } : { method, dial, phone, cardLast4: cardNumber.slice(-4) });
    nav.pop();
  };

  return (
    <Scaffold
      title="Choisir un moyen de paiement"
      bottom={
        <div className="bottom-action" style={{ display: 'flex' }}>
          <button type="button" className="secondary-button" style={{ flex: 1 }} onClick={nav.pop}>
            Annuler
          </button>
          <span style={{ width: 12, flexShrink: 0 }} />
          <button type="button" className="primary-button" style={{ flex: 1 }} onClick={validate}>
            Valider
          </button>
        </div>
      }
    >
      <div style={{ padding: '10px 16px 24px' }}>
        <div style={{ fontSize: 16.5, fontWeight: 800, padding: '4px 2px 12px' }}>Sélectionner un moyen de paiement</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', columnGap: 10, rowGap: 10 }}>
          {Constants.paymentMethods.map((m) => {
            const selected = m.id === method.id;
            return (
              <button
                key={m.id}
                type="button"
                className="tappable"
                aria-pressed={selected}
                aria-label={m.name}
                onClick={() => {
                  setMethod(m);
                  setErrors({});
                }}
                style={{
                  position: 'relative',
                  padding: '14px 6px 12px',
                  borderRadius: 18,
                  background: selected ? ZenColors.tint : '#fff',
                  border: `2px solid ${selected ? ZenColors.blue : ZenColors.line}`,
                  boxShadow: selected ? '0 8px 20px rgba(14,114,190,.16)' : softShadow,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                }}
              >
                {selected && (
                  <span style={{ position: 'absolute', top: 6, right: 6, color: ZenColors.blue, display: 'flex' }}>
                    <MdCheckCircle size={20} />
                  </span>
                )}
                <PaymentLogo method={m} size={50} />
                <span style={{ marginTop: 8, fontSize: 14.5, fontWeight: 800, letterSpacing: 0.4, color: selected ? ZenColors.blue : ZenColors.ink }}>
                  {m.short}
                </span>
              </button>
            );
          })}
        </div>

        <div style={{ height: 26 }} />
        {method.kind === 'mobile' ? (
          <>
            <div style={{ fontSize: 16.5, fontWeight: 800, padding: '0 2px 4px' }}>Informations de téléphone</div>
            <div style={{ fontSize: 14, color: ZenColors.muted, padding: '0 2px 12px', lineHeight: 1.4 }}>
              Numéro {method.short} qui sera débité. Vous pouvez payer depuis le numéro d'un proche.
            </div>
            <PhoneField
              dial={dial}
              phone={phone}
              onDial={setDial}
              onPhone={(v) => {
                setPhone(v);
                setErrors({});
              }}
              hint={`Numéro ${method.short}`}
              error={errors.phone}
            />
            {own && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
                <button
                  type="button"
                  className={`chip${isOwn ? ' selected' : ''}`}
                  onClick={() => {
                    setDial(own.dial);
                    setPhone(own.phone);
                    setErrors({});
                  }}
                >
                  Mon numéro
                </button>
                <button
                  type="button"
                  className={`chip${isOwn ? '' : ' selected'}`}
                  onClick={() => {
                    if (isOwn) setPhone('');
                    setErrors({});
                  }}
                >
                  Un autre numéro
                </button>
              </div>
            )}
          </>
        ) : (
          <>
            <div style={{ fontSize: 16.5, fontWeight: 800, padding: '0 2px 12px' }}>Informations de la carte</div>
            <ZenField
              hint="Numéro de la carte"
              value={cardNumber}
              onChange={setCardNumber}
              digitsOnly
              maxLength={16}
              icon={<MdCreditCard size={22} />}
              error={errors.card}
              autoComplete="cc-number"
            />
            <div style={{ height: 12 }} />
            <div style={{ display: 'flex' }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <ZenField hint="MM / AA" value={expiry} onChange={setExpiry} digitsOnly maxLength={4} icon={<MdEvent size={22} />} error={errors.expiry} autoComplete="cc-exp" />
              </div>
              <span style={{ width: 12, flexShrink: 0 }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <ZenField hint="CVV" value={cvv} onChange={setCvv} digitsOnly maxLength={3} secret icon={<MdLockOutline size={22} />} error={errors.cvv} autoComplete="cc-csc" />
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 14, fontSize: 13.5, color: ZenColors.muted }}>
              <MdLockOutline size={18} />
              <span>Paiement sécurisé 3-D Secure. Le numéro complet n'est pas conservé.</span>
            </div>
          </>
        )}
      </div>
    </Scaffold>
  );
}

/** « Confirmez le paiement sur votre téléphone » : `start` crée le paiement au serveur
 * (et le recrée à chaque nouvelle tentative), puis l'écran suit son état jusqu'à la
 * confirmation de l'opérateur (3 min au plus). `onSuccess` enchaîne sur l'écran suivant. */
export function PendingPaymentScreen(props: {
  payment: PaymentChoice;
  amount: number;
  label: string;
  start: () => Promise<number>;
  onSuccess: () => void;
}) {
  const state = useAppState();
  const nav = useNav();
  const [attempt, setAttempt] = useState(0);
  const [phase, setPhase] = useState<Phase>('waiting');
  const [left, setLeft] = useState(TIMEOUT_S);
  const [failure, setFailure] = useState<string | null>(null);
  const done = useRef(false);
  // Un seul paiement par tentative, même si l'effet est rejoué (StrictMode, remontage).
  const started = useRef<{ attempt: number; request: Promise<number> } | null>(null);

  useEffect(() => {
    setPhase('waiting');
    setLeft(TIMEOUT_S);
    setFailure(null);
    let stopped = false;
    let poll = 0;
    let expiresAt = Date.now() + TIMEOUT_S * 1000;
    const tick = window.setInterval(() => setLeft(Math.max(0, Math.round((expiresAt - Date.now()) / 1000))), 1000);
    if (started.current?.attempt !== attempt) started.current = { attempt, request: props.start() };
    started.current.request
      .then((id) => {
        if (stopped) return;
        poll = window.setInterval(async () => {
          try {
            const p = await state.paymentStatus(id);
            if (stopped) return;
            expiresAt = p.expiresAt.getTime();
            if (p.status !== 'waiting') {
              window.clearInterval(poll);
              if (p.failureReason) setFailure(p.failureReason);
              setPhase(p.status);
            }
          } catch {
            // connexion perdue un instant : on réessaie au tour suivant
          }
        }, POLL_MS);
      })
      .catch((e) => {
        if (stopped) return;
        setFailure(errorMessage(e));
        setPhase('failed');
      });
    return () => {
      stopped = true;
      window.clearInterval(poll);
      window.clearInterval(tick);
    };
    // Une nouvelle tentative relance la demande à l'opérateur.
  }, [attempt]);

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
      title: props.payment.method.kind === 'card' ? 'Confirmez le paiement par carte' : 'Confirmez le paiement sur le téléphone',
      text:
        props.payment.method.kind === 'card'
          ? `Validez le paiement de la ${payerLabel(props.payment)} avec le code 3-D Secure envoyé par votre banque.`
          : props.payment.method.id === 'ecobank'
            ? `Validez la demande reçue dans l'application Ecobank Mobile liée au ${payerLabel(props.payment)}.`
            : `Validez la demande ${props.payment.method.name} reçue au ${payerLabel(props.payment)} avec le code secret mobile money.`,
    },
    success: {
      icon: <MdCheckCircle size={84} color={ZenColors.success} />,
      title: 'Paiement confirmé',
      text: 'Merci, votre paiement est reçu.',
    },
    failed: {
      icon: <MdErrorOutline size={84} color={ZenColors.danger} />,
      title: 'Paiement échoué',
      text:
        failure ??
        (props.payment.method.kind === 'card'
          ? "La banque n'a pas confirmé le paiement. Vérifiez votre carte puis réessayez."
          : "L'opérateur n'a pas confirmé le paiement. Vérifiez le solde mobile money puis réessayez."),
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
          <PaymentLogo method={props.payment.method} size={52} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 16, fontWeight: 700 }}>{props.payment.method.name}</div>
            <div style={{ fontSize: 14, fontWeight: 600, color: ZenColors.inkSoft }}>{props.label}</div>
            <div style={{ fontSize: 13.5, fontWeight: 600, color: ZenColors.muted }}>{payerLabel(props.payment)}</div>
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
