import { useEffect, useRef, useState } from 'react';
import { MdCancel, MdCheckCircle, MdClose, MdFlashlightOff, MdFlashlightOn, MdKeyboard, MdNoPhotography } from 'react-icons/md';

import type { PaymentRequest, ZenCard } from '../models';
import { useLayer, useNav } from '../navigation';
import { errorMessage } from '../api/client';
import { useAppState, type QrPayResult } from '../state/appState';
import { ZenColors } from '../theme';
import { useUi } from '../ui';
import { dateTimeLabel, money, spacedCardNumber } from '../utils/format';
import { ensureOnline } from '../utils/online';
import { BottomAction, IconButton, PillButton, PrimaryButton, ZenField } from '../widgets/common';
import { InfoRow, Panel } from '../widgets/kit';
import { Scaffold } from '../widgets/scaffold';
import { ZenCardThumbnail } from '../widgets/ZenCardView';
import { askPin, pickCard, usePaymentGuard } from './PaymentSheets';
import { RechargeScreen } from './RechargeScreen';

const CODE_LENGTH = 8;

/** Bouton « Payer » : carte liée et connexion requises. */
export function useStartQrPayment() {
  const guard = usePaymentGuard();
  const nav = useNav();
  return () => {
    if (guard()) nav.push(<ScanQrScreen />);
  };
}

interface BarcodeDetectorLike {
  detect: (source: HTMLVideoElement) => Promise<{ rawValue: string }[]>;
}

type CameraState = 'starting' | 'running' | 'denied' | 'unavailable';

function ScanQrScreen() {
  const state = useAppState();
  const nav = useNav();
  const ui = useUi();
  const { isTop } = useLayer();
  const video = useRef<HTMLVideoElement>(null);
  const [camera, setCamera] = useState<CameraState>('starting');
  const [torch, setTorch] = useState<boolean | null>(null);
  const track = useRef<MediaStreamTrack | null>(null);
  const handled = useRef(false);

  const handleCode = async (raw: string) => {
    if (handled.current) return;
    handled.current = true;
    let found: Awaited<ReturnType<typeof state.lookupPaymentRequest>>;
    try {
      found = await state.lookupPaymentRequest(raw);
    } catch (e) {
      handled.current = false;
      ui.showMessage(errorMessage(e));
      return;
    }
    if (found === 'unknown') {
      handled.current = false;
      ui.showMessage('Code inconnu. Vérifiez le code affiché à la caisse.');
      return;
    }
    if (found === 'paid' || found === 'expired') nav.push(<QrResultScreen result={{ ok: false, reason: found }} retrySteps={1} />);
    else nav.push(<ConfirmQrScreen request={found} />);
  };

  // La caméra ne tourne que lorsque l'écran est visible.
  useEffect(() => {
    if (!isTop) return;
    handled.current = false;
    let stopped = false;
    let stream: MediaStream | null = null;
    let scan = 0;
    const start = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCamera('unavailable');
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
      } catch (e) {
        setCamera((e as DOMException).name === 'NotAllowedError' ? 'denied' : 'unavailable');
        return;
      }
      if (stopped) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      const v = video.current!;
      v.srcObject = stream;
      await v.play().catch(() => undefined);
      setCamera('running');
      track.current = stream.getVideoTracks()[0];
      const caps = (track.current.getCapabilities?.() ?? {}) as { torch?: boolean };
      setTorch(caps.torch ? false : null);
      const Detector = (window as unknown as { BarcodeDetector?: new (o: object) => BarcodeDetectorLike }).BarcodeDetector;
      if (!Detector) return;
      const detector = new Detector({ formats: ['qr_code'] });
      scan = window.setInterval(async () => {
        if (v.readyState < 2) return;
        const codes = await detector.detect(v).catch(() => []);
        if (codes.length > 0) handleCode(codes[0].rawValue);
      }, 350);
    };
    start();
    return () => {
      stopped = true;
      window.clearInterval(scan);
      stream?.getTracks().forEach((t) => t.stop());
      track.current = null;
      setTorch(null);
    };
    // handleCode lit l'état courant à chaque détection.
  }, [isTop]);

  const toggleTorch = async () => {
    if (!track.current || torch == null) return;
    try {
      await track.current.applyConstraints({ advanced: [{ torch: !torch } as MediaTrackConstraintSet] });
      setTorch(!torch);
    } catch {
      ui.showMessage('Lampe indisponible sur ce téléphone.');
    }
  };

  const enterCode = async () => {
    const code = await ui.showSheet<string>((close) => <CodeSheet close={close} />);
    if (code) handleCode(code);
  };

  return (
    <div className="scanner">
      <video ref={video} muted playsInline style={{ display: camera === 'running' ? 'block' : 'none' }} />
      <div style={{ position: 'relative', padding: '8px 6px', paddingTop: 'calc(8px + env(safe-area-inset-top))', display: 'flex', alignItems: 'center' }}>
        <IconButton label="Fermer" color="#fff" onClick={nav.pop}>
          <MdClose size={28} />
        </IconButton>
        <span style={{ flex: 1, textAlign: 'center', fontSize: 19, fontWeight: 600 }}>Payer par QR</span>
        {torch != null ? (
          <IconButton label={torch ? 'Éteindre la lampe' : 'Allumer la lampe'} color="#fff" onClick={toggleTorch}>
            {torch ? <MdFlashlightOn size={26} /> : <MdFlashlightOff size={26} />}
          </IconButton>
        ) : (
          <span style={{ width: 48 }} />
        )}
      </div>
      <div style={{ position: 'relative', flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 24, textAlign: 'center' }}>
        {camera === 'running' || camera === 'starting' ? (
          <>
            <div className="scanner-frame" />
            <div style={{ height: 22 }} />
            <div style={{ fontSize: 17, fontWeight: 600 }}>Scannez le QR affiché à la caisse</div>
          </>
        ) : (
          <>
            <MdNoPhotography size={64} />
            <div style={{ height: 14 }} />
            <div style={{ fontSize: 17, fontWeight: 600 }}>
              {camera === 'denied' ? "L'accès à la caméra est refusé" : 'Caméra indisponible'}
            </div>
            <div style={{ height: 6 }} />
            <div style={{ fontSize: 15, opacity: 0.8 }}>
              {camera === 'denied'
                ? "Autorisez la caméra pour ZenFamili dans les réglages du téléphone, ou saisissez le code imprimé sous le QR."
                : 'Saisissez le code imprimé sous le QR.'}
            </div>
          </>
        )}
      </div>
      <div style={{ position: 'relative', padding: '12px 20px calc(24px + env(safe-area-inset-bottom))' }}>
        <button
          type="button"
          onClick={enterCode}
          style={{ width: '100%', height: 56, borderRadius: 20, background: 'rgba(255,255,255,.16)', color: '#fff', fontSize: 17, fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}
        >
          <MdKeyboard size={24} />
          Saisir le code
        </button>
      </div>
    </div>
  );
}

function CodeSheet({ close }: { close: (code?: string) => void }) {
  const [code, setCode] = useState('');
  return (
    <form
      style={{ padding: '24px 16px 16px' }}
      onSubmit={(e) => {
        e.preventDefault();
        if (code.length === CODE_LENGTH) close(code);
      }}
    >
      <div style={{ fontSize: 21, fontWeight: 700 }}>Saisir le code</div>
      <div style={{ fontSize: 15, color: ZenColors.inkSoft, marginTop: 4 }}>Le code de 8 caractères imprimé sous le QR.</div>
      <div style={{ height: 16 }} />
      <ZenField
        hint="Code de paiement"
        value={code}
        onChange={(v) => setCode(v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, CODE_LENGTH))}
        textStyle={{ letterSpacing: 4, fontSize: 20 }}
        autoFocus
      />
      <div style={{ height: 16 }} />
      <PrimaryButton label="Valider" onClick={code.length === CODE_LENGTH ? () => close(code) : undefined} />
    </form>
  );
}

function useSecondsLeft(until: Date) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  return Math.max(0, Math.ceil((until.getTime() - now) / 1000));
}

function ConfirmQrScreen({ request }: { request: PaymentRequest }) {
  const state = useAppState();
  const nav = useNav();
  const ui = useUi();
  const [chosen, setChosen] = useState<ZenCard | null>(null);
  const card = chosen ?? state.primaryCard!;
  const left = useSecondsLeft(request.expiresAt);
  const missing = request.total - card.balance;
  const expired = left === 0;

  const confirm = async () => {
    if (!ensureOnline(ui)) return;
    const pin = await askPin(ui, card, { amount: request.total, label: request.merchant });
    if (!pin) return;
    const result: QrPayResult = await state.payQr(card, request, pin);
    nav.push(<QrResultScreen result={result} request={request} retrySteps={1} />);
  };

  const changeCard = async () => {
    const picked = await pickCard(ui, state.cards);
    if (picked) setChosen(picked);
  };

  return (
    <Scaffold
      title="Confirmer le paiement"
      background={ZenColors.page}
      bottom={
        expired ? (
          <BottomAction label="Demande expirée" />
        ) : missing > 0 ? (
          <BottomAction label="Recharger" onClick={() => nav.push(<RechargeScreen card={card} />)} />
        ) : (
          <BottomAction label="Confirmer" onClick={confirm} />
        )
      }
    >
      <div style={{ padding: '6px 14px 18px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <Panel style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 15, fontWeight: 600, color: ZenColors.inkSoft }}>Payer à</div>
          <div style={{ fontSize: 21, fontWeight: 700 }}>{request.merchant}</div>
          <div style={{ height: 6 }} />
          <div style={{ fontSize: 34, fontWeight: 800, color: ZenColors.blue }}>{money(request.total)} XOF</div>
          <div style={{ fontSize: 14, fontWeight: 600, color: expired ? ZenColors.danger : '#6E6E6E' }}>
            {expired ? 'La demande a expiré : scannez un nouveau QR.' : `Expire dans ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`}
          </div>
        </Panel>
        {request.lines.length === 0 && request.description && (
          <Panel title="Détail">
            <div style={{ fontSize: 15 }}>{request.description}</div>
          </Panel>
        )}
        {request.lines.length > 0 && (
          <Panel title="Détail">
            {request.lines.map((l) => (
              <InfoRow key={l.name} label={`${l.quantity} × ${l.name}`} value={`${money(l.quantity * l.price)} F`} />
            ))}
            <InfoRow label="Total" value={`${money(request.total)} F`} strong />
          </Panel>
        )}
        <Panel title="Carte utilisée">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <ZenCardThumbnail width={70} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 14.5, fontWeight: 700, color: ZenColors.blue }}>{spacedCardNumber(card.number)}</div>
              <div style={{ fontSize: 14, color: ZenColors.inkSoft }}>Solde : {money(card.balance)} XOF</div>
            </div>
            {state.cards.length > 1 && <PillButton label="Modifier" onClick={changeCard} />}
          </div>
          <div style={{ height: 8 }} />
          {missing > 0 ? (
            <div style={{ padding: 12, borderRadius: 12, background: ZenColors.dangerTint, color: ZenColors.danger, fontWeight: 700, fontSize: 15 }}>
              Solde insuffisant : il manque {money(missing)} XOF.
            </div>
          ) : (
            <InfoRow label="Solde après paiement" value={`${money(card.balance - request.total)} XOF`} />
          )}
        </Panel>
      </div>
    </Scaffold>
  );
}

const refusals: Record<Exclude<QrPayResult, { ok: true }>['reason'], string> = {
  insufficient: 'Solde insuffisant sur la carte.',
  wrongPin: 'Code PIN incorrect.',
  blocked: 'Carte bloquée. Contactez le support ZenFamili.',
  expired: 'La demande de paiement a expiré.',
  paid: 'Cette demande a déjà été payée.',
  other: "Le paiement n'a pas abouti.",
};

function QrResultScreen(props: { result: QrPayResult; request?: PaymentRequest; retrySteps: number }) {
  const nav = useNav();
  const ui = useUi();
  const { result, request } = props;

  if (!result.ok) {
    const canRetry = result.reason === 'wrongPin' || result.reason === 'insufficient';
    return (
      <Scaffold title="Paiement refusé" back={false}>
        <div style={{ flex: 1, padding: 24, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
          <MdCancel size={90} color={ZenColors.danger} />
          <div style={{ height: 14 }} />
          <div style={{ fontSize: 23, fontWeight: 700 }}>Paiement refusé</div>
          <div style={{ height: 8 }} />
          <div style={{ fontSize: 16, color: ZenColors.inkSoft }}>{result.message ?? refusals[result.reason]}</div>
          {request && (
            <div style={{ fontSize: 15, marginTop: 6 }}>
              {request.merchant} · {money(request.total)} XOF
            </div>
          )}
        </div>
        <div className="bottom-action" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {canRetry && <PrimaryButton label="Réessayer" onClick={() => nav.popN(props.retrySteps)} />}
          <button type="button" className="secondary-button" onClick={nav.popToRoot}>
            Fermer
          </button>
        </div>
      </Scaffold>
    );
  }

  const share = async () => {
    const text = `Reçu ZenFamili\n${request?.merchant}\n${money(request?.total ?? 0)} XOF\n${dateTimeLabel(result.date)}\nRéf. ${result.ref}`;
    if (navigator.share) {
      await navigator.share({ title: 'Reçu ZenFamili', text }).catch(() => undefined);
      return;
    }
    await navigator.clipboard?.writeText(text);
    ui.showMessage('Reçu copié dans le presse-papiers.');
  };

  return (
    <Scaffold title="Paiement réussi" back={false} background={ZenColors.page}>
      <div style={{ padding: '20px 16px', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
        <MdCheckCircle size={96} color={ZenColors.success} />
        <div style={{ height: 10 }} />
        <div style={{ fontSize: 34, fontWeight: 800 }}>{money(request?.total ?? 0)} XOF</div>
        <div style={{ fontSize: 17, fontWeight: 600, color: ZenColors.inkSoft }}>payés à {request?.merchant}</div>
        <div style={{ height: 20 }} />
        <Panel style={{ width: '100%', textAlign: 'left' }}>
          <InfoRow label="Date et heure" value={dateTimeLabel(result.date)} />
          <InfoRow label="Référence" value={result.ref} />
          <InfoRow label="Nouveau solde" value={`${money(result.balance)} XOF`} strong color={ZenColors.blue} />
        </Panel>
      </div>
      <div style={{ flex: 1 }} />
      <div className="bottom-action" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <button type="button" className="secondary-button" onClick={share}>
          Partager le reçu
        </button>
        <PrimaryButton label="Terminé" onClick={nav.popToRoot} />
      </div>
    </Scaffold>
  );
}
