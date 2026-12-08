import { useState } from 'react';
import { MdBackspace, MdCreditCard, MdLockOutline } from 'react-icons/md';

import { errorCode, errorMessage } from '../api/client';

import type { ZenCard } from '../models';
import { useNav } from '../navigation';
import { appState, useAppState } from '../state/appState';
import { ZenColors } from '../theme';
import { useUi } from '../ui';
import { money, spacedCardNumber } from '../utils/format';
import { ensureOnline } from '../utils/online';
import { ListTile, PrimaryButton, ZenField } from '../widgets/common';
import { SheetTitle } from '../widgets/kit';
import { ZenCardThumbnail } from '../widgets/ZenCardView';
import { OrderCardScreen } from './CardOrderScreens';

type Ui = ReturnType<typeof useUi>;
type Nav = ReturnType<typeof useNav>;

/** Numéros du Station Manager : 12 chiffres (cartes à puce) à 20 (anciennes cartes). */
const MIN_NUMBER_LENGTH = 12;
const NUMBER_LENGTH = 20;
const PIN_LENGTH = 4;

export function AddCardSheet({ close }: { close: () => void }) {
  const ui = useUi();
  const [number, setNumber] = useState('');
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    if (number.length < MIN_NUMBER_LENGTH) {
      setError(`Saisissez le numéro imprimé sur la carte (${MIN_NUMBER_LENGTH} chiffres au moins).`);
      return;
    }
    if (pin.length !== PIN_LENGTH) {
      setError('Saisissez le code PIN de la carte (4 chiffres).');
      return;
    }
    if (busy) return;
    setBusy(true);
    try {
      await appState.addCard(number, pin);
      close();
      ui.showMessage('ZenCard ajoutée.');
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <form
      style={{ padding: '24px 16px 16px' }}
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <div style={{ fontSize: 21, fontWeight: 700 }}>Ajouter une carte</div>
      <div style={{ height: 16 }} />
      <ZenField
        hint="Numéro de la carte"
        value={number}
        onChange={setNumber}
        digitsOnly
        maxLength={NUMBER_LENGTH}
        icon={<MdCreditCard size={24} color={ZenColors.blue} />}
        textStyle={{ fontWeight: 400, color: ZenColors.ink }}
        autoFocus
      />
      <div style={{ height: 12 }} />
      <ZenField
        hint="Code PIN de la carte"
        value={pin}
        onChange={setPin}
        digitsOnly
        secret
        maxLength={PIN_LENGTH}
        icon={<MdLockOutline size={24} color={ZenColors.blue} />}
        error={error}
        textStyle={{ fontWeight: 400, color: ZenColors.ink }}
      />
      <div style={{ height: 16 }} />
      <PrimaryButton label={busy ? 'Vérification…' : 'Ajouter'} onClick={submit} />
    </form>
  );
}

export const openAddCard = (ui: Ui) => ui.showSheet((close) => <AddCardSheet close={close} />);

/** Feuille « Carte nécessaire » : toute action qui paie sans carte liée. */
export function showCardRequired(ui: Ui, nav: Nav) {
  return ui.showSheet<void>((close) => (
    <div style={{ padding: '26px 20px 16px', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
      <ZenCardThumbnail width={150} />
      <div style={{ height: 18 }} />
      <div style={{ fontSize: 21, fontWeight: 700 }}>Une ZenCard est nécessaire pour payer</div>
      <div style={{ height: 8 }} />
      <div style={{ fontSize: 15, color: ZenColors.inkSoft }}>Payez carburant, repas et courses dans les Oasis, Bonici et Daba.</div>
      <div style={{ fontSize: 15, color: ZenColors.inkSoft }}>Rechargez-la par mobile money et suivez vos dépenses ici.</div>
      <div style={{ height: 22 }} />
      <PrimaryButton
        label="Commander ma ZenCard"
        onClick={() => {
          close();
          nav.push(<OrderCardScreen />);
        }}
      />
      <div style={{ height: 10 }} />
      <button
        type="button"
        className="secondary-button"
        onClick={() => {
          close();
          openAddCard(ui);
        }}
      >
        Ajouter ma carte
      </button>
      <div style={{ height: 6 }} />
      <button type="button" className="text-button" style={{ fontSize: 16 }} onClick={() => close()}>
        Plus tard
      </button>
    </div>
  ));
}

/** Avant de payer : connexion présente et carte liée. Renvoie la carte à
 * utiliser, ou `null` après avoir affiché le message ou la feuille adaptés. */
export function usePaymentGuard() {
  const state = useAppState();
  const ui = useUi();
  const nav = useNav();
  return (): ZenCard | null => {
    if (!ensureOnline(ui)) return null;
    const card = state.primaryCard;
    if (!card) {
      showCardRequired(ui, nav);
      return null;
    }
    return card;
  };
}

/** Choix de la carte qui paie (quand le compte en a plusieurs). */
export async function pickCard(ui: Ui, cards: ZenCard[]): Promise<ZenCard | undefined> {
  if (cards.length < 2) {
    ui.showMessage("Vous n'avez qu'une seule ZenCard.");
    return undefined;
  }
  return ui.showSheet<ZenCard>((close) => (
    <div style={{ padding: '8px 0' }}>
      <SheetTitle>Payer avec</SheetTitle>
      {cards.map((c) => (
        <ListTile
          key={c.id}
          leading={<ZenCardThumbnail width={56} />}
          title={c.owner}
          subtitle={`${spacedCardNumber(c.number)} — ${money(c.balance)} XOF${c.blocked ? ' — bloquée' : ''}`}
          onClick={() => close(c)}
        />
      ))}
    </div>
  ));
}

/** Code PIN de la carte avant toute dépense : renvoie le code saisi (vérifié par le serveur
 * avec la dépense), ou `undefined` si le client annule ou si la carte est bloquée. */
export async function askPin(ui: Ui, card: ZenCard, opts: { amount: number; label: string }): Promise<string | undefined> {
  if (card.blocked) {
    ui.showMessage('Carte bloquée. Contactez le support ZenFamili.');
    return undefined;
  }
  if (!card.pinSet) return choosePin(ui, card);
  return ui.showSheet<string>((close) => <PinSheet card={card} amount={opts.amount} label={opts.label} close={close} />);
}

/** Carte remise sans code PIN : le client le choisit (deux fois) avant sa première dépense. */
async function choosePin(ui: Ui, card: ZenCard): Promise<string | undefined> {
  const first = await ui.showSheet<string>((close) => <PinSheet card={card} title="Choisissez le code PIN de la carte" close={close} />);
  if (!first) return undefined;
  const again = await ui.showSheet<string>((close) => <PinSheet card={card} title="Confirmez le code PIN" close={close} />);
  if (!again) return undefined;
  if (again !== first) {
    ui.showMessage('Les deux codes ne correspondent pas.');
    return undefined;
  }
  try {
    await appState.setCardPin(card, first);
  } catch (e) {
    ui.showMessage(errorMessage(e));
    return undefined;
  }
  ui.showMessage('Code PIN enregistré.');
  return first;
}

/** Message après une dépense refusée (PIN, solde, plafond, carte bloquée…). */
export function cardRefusedMessage(ui: Ui, e: unknown) {
  const code = errorCode(e);
  if (code === 'PIN_INCORRECT') ui.showMessage('Code PIN incorrect.');
  else if (code === 'SOLDE_INSUFFISANT') ui.showMessage('Solde insuffisant. Rechargez votre ZenCard.');
  else ui.showMessage(errorMessage(e));
}

function PinSheet(props: { card: ZenCard; amount?: number; label?: string; title?: string; close: (pin?: string) => void }) {
  const [pin, setPin] = useState('');
  const type = (digit: string) => {
    const next = (pin + digit).slice(0, PIN_LENGTH);
    setPin(next);
    if (next.length === PIN_LENGTH) window.setTimeout(() => props.close(next), 150);
  };
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
  return (
    <div style={{ padding: '22px 20px 18px' }}>
      <div style={{ textAlign: 'center', fontSize: 20, fontWeight: 700 }}>{props.title ?? 'Code PIN de la carte'}</div>
      {props.amount != null && (
        <div style={{ textAlign: 'center', fontSize: 15, color: ZenColors.inkSoft, marginTop: 4 }}>
          {props.label} · <strong style={{ color: ZenColors.blue }}>{money(props.amount)} XOF</strong>
        </div>
      )}
      <div style={{ textAlign: 'center', fontSize: 13, color: '#6E6E6E', marginTop: 2 }}>
        Carte {spacedCardNumber(props.card.number).slice(-9)}
      </div>
      <div style={{ height: 22 }} />
      <div className="pin-dots" aria-label={`${pin.length} chiffres saisis sur ${PIN_LENGTH}`}>
        {Array.from({ length: PIN_LENGTH }, (_, i) => (
          <span key={i} className={i < pin.length ? 'filled' : ''} />
        ))}
      </div>
      <div style={{ height: 22 }} />
      <div className="keypad">
        {keys.map((k) => (
          <button key={k} type="button" onClick={() => type(k)}>
            {k}
          </button>
        ))}
        {/* L'empreinte ne remplace pas encore le PIN : le serveur le vérifie à chaque dépense. */}
        <span />
        <button type="button" onClick={() => type('0')}>
          0
        </button>
        <button type="button" aria-label="Effacer" onClick={() => setPin(pin.slice(0, -1))}>
          <MdBackspace size={24} />
        </button>
      </div>
      <div style={{ height: 8 }} />
      <button type="button" className="text-button" style={{ width: '100%', justifyContent: 'center', fontSize: 16 }} onClick={() => props.close()}>
        Annuler
      </button>
    </div>
  );
}
