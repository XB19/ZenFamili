import { useState, type ComponentType } from 'react';
import { MdChevronRight, MdDeleteOutline, MdEdit, MdLockOutline, MdMailOutline, MdPersonOutline, MdVerified } from 'react-icons/md';

import { errorMessage } from '../api/client';
import type { Certification } from '../models';
import { useNav } from '../navigation';
import { CARDS_TAB, useAppState } from '../state/appState';
import { ZenColors } from '../theme';
import { useUi } from '../ui';
import { money, spacedCardNumber } from '../utils/format';
import { ListTile, PrimaryButton, ZenField } from '../widgets/common';
import { fullPhone, Panel, PhoneField, PHONE_LENGTH, StatusPill, type Tone } from '../widgets/kit';
import { Scaffold } from '../widgets/scaffold';
import { ZenCardThumbnail } from '../widgets/ZenCardView';
import { NewPasswordScreen, validEmail } from './AuthScreens';
import { OrderCardScreen } from './CardOrderScreens';
import { CertifyScreen } from './CertifyScreen';

const certifications: Record<Certification, { label: string; tone: Tone }> = {
  none: { label: 'Non certifié', tone: 'grey' },
  pending: { label: 'En cours de vérification', tone: 'orange' },
  verified: { label: 'Certifié', tone: 'green' },
};

type Icon = ComponentType<{ size?: number; color?: string }>;

export function MyAccountScreen() {
  const state = useAppState();
  const nav = useNav();
  const ui = useUi();
  const account = state.account;
  if (!account) return <Scaffold title="Mon compte" />;
  const cert = certifications[account.certification];
  const initials = `${account.firstName[0] ?? ''}${account.lastName[0] ?? ''}`.toUpperCase();

  const remove = async () => {
    const deleted = await ui.showDialog<boolean>((close) => <DeleteAccountDialog close={close} />);
    if (!deleted) return;
    nav.popToRoot();
    ui.showMessage('Votre compte a été supprimé.');
  };

  return (
    <Scaffold title="Mon compte" background={ZenColors.page}>
      <div style={{ padding: '8px 14px 24px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <Panel>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <span
              style={{
                width: 58,
                height: 58,
                borderRadius: '50%',
                background: `linear-gradient(135deg, ${ZenColors.blue}, ${ZenColors.green})`,
                color: '#fff',
                fontSize: 22,
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              {initials}
            </span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 19, fontWeight: 700 }}>
                {account.firstName} {account.lastName}
              </div>
              <div style={{ fontSize: 15, fontWeight: 600, color: ZenColors.inkSoft }}>{fullPhone(account.dial, account.phone)}</div>
              <div style={{ fontSize: 14.5, color: account.email ? ZenColors.inkSoft : '#9A9A9A' }}>{account.email || 'Aucun email'}</div>
            </div>
          </div>
        </Panel>

        <Panel title="Certification">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <MdVerified size={26} color={account.certification === 'verified' ? ZenColors.success : ZenColors.grey} />
            <span style={{ flex: 1 }}>
              <StatusPill label={cert.label} tone={cert.tone} />
            </span>
            {account.certification === 'none' && (
              <button type="button" className="link-button" onClick={() => nav.push(<CertifyScreen />)}>
                Certifier mon compte
              </button>
            )}
          </div>
        </Panel>

        <Panel title="ZenCards liées">
          {state.cards.length === 0 ? (
            <div>
              <div style={{ fontSize: 15, color: ZenColors.inkSoft }}>Aucune carte liée à ce compte.</div>
              <button type="button" className="link-button" onClick={() => nav.push(<OrderCardScreen />)}>
                Commander ma ZenCard
              </button>
            </div>
          ) : (
            state.cards.map((c) => (
              <button
                key={c.id}
                type="button"
                className="tappable"
                onClick={() => {
                  state.setTab(CARDS_TAB);
                  nav.popToRoot();
                }}
                style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 12, padding: '6px 0', textAlign: 'left' }}
              >
                <ZenCardThumbnail width={58} />
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ display: 'block', fontSize: 14.5, fontWeight: 700, color: ZenColors.blue }}>{spacedCardNumber(c.number)}</span>
                  <span style={{ display: 'block', fontSize: 13.5, color: ZenColors.inkSoft }}>
                    {money(c.balance)} XOF{c.blocked ? ' · bloquée' : ''}
                  </span>
                </span>
              </button>
            ))
          )}
        </Panel>

        <div className="card" style={{ overflow: 'hidden', padding: '4px 0' }}>
          <ActionRow icon={MdEdit} label="Modifier" onClick={() => nav.push(<EditAccountScreen />)} />
          <ActionRow icon={MdLockOutline} label="Changer le mot de passe" onClick={() => nav.push(<ChangePasswordScreen />)} />
          <ActionRow icon={MdDeleteOutline} label="Supprimer mon compte" danger onClick={remove} />
        </div>
      </div>
    </Scaffold>
  );
}

function ActionRow(props: { icon: Icon; label: string; onClick: () => void; danger?: boolean }) {
  const Icon = props.icon;
  return (
    <ListTile
      onClick={props.onClick}
      leading={
        <span className="icon-chip" style={props.danger ? { background: ZenColors.dangerTint, color: ZenColors.danger } : undefined}>
          <Icon size={21} />
        </span>
      }
      title={<span style={{ fontSize: 16, fontWeight: 600, color: props.danger ? ZenColors.danger : ZenColors.ink }}>{props.label}</span>}
      trailing={<MdChevronRight size={24} color={ZenColors.muted} />}
    />
  );
}

function DeleteAccountDialog({ close }: { close: (deleted?: boolean) => void }) {
  const state = useAppState();
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const confirm = async () => {
    try {
      await state.deleteAccount(password);
      close(true);
    } catch (e) {
      setError(errorMessage(e));
    }
  };
  return (
    <>
      <h2 className="dialog-title">Supprimer mon compte</h2>
      <div className="dialog-content">
        Votre compte et ses données seront supprimés. Vos ZenCards restent utilisables en station. Saisissez votre mot de passe pour confirmer.
      </div>
      <div style={{ height: 14 }} />
      <ZenField hint="Mot de passe" value={password} onChange={setPassword} secret error={error} autoComplete="current-password" autoFocus />
      <div className="dialog-actions">
        <button type="button" className="text-button" onClick={() => close(false)}>
          Annuler
        </button>
        <button type="button" className="text-button" style={{ color: ZenColors.danger }} onClick={confirm}>
          Supprimer
        </button>
      </div>
    </>
  );
}

/** Nom et email ; un nouveau téléphone repasse par la vérification. */
function EditAccountScreen() {
  const state = useAppState();
  const nav = useNav();
  const ui = useUi();
  const account = state.account!;
  const [firstName, setFirstName] = useState(account.firstName);
  const [lastName, setLastName] = useState(account.lastName);
  const [email, setEmail] = useState(account.email);
  const [dial, setDial] = useState(account.dial);
  const [phone, setPhone] = useState(account.phone);
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});

  const save = async () => {
    const phoneChanged = dial !== account.dial || phone !== account.phone;
    const e = {
      firstName: firstName.trim() === '' ? 'Renseignez votre prénom' : undefined,
      lastName: lastName.trim() === '' ? 'Renseignez votre nom' : undefined,
      email: validEmail(email.trim()) ? undefined : 'Adresse email invalide',
      // Le serveur ne permet pas encore de changer de numéro.
      phone:
        phone.length !== PHONE_LENGTH
          ? 'Numéro de téléphone invalide'
          : phoneChanged
            ? "Le changement de numéro n'est pas encore disponible : contactez le support."
            : undefined,
    };
    setErrors(e);
    if (Object.values(e).some(Boolean)) return;
    try {
      await state.updateAccount({ firstName: firstName.trim(), lastName: lastName.trim(), email: email.trim() });
    } catch (err) {
      setErrors({ email: errorMessage(err) });
      return;
    }
    nav.pop();
    ui.showMessage('Compte mis à jour.');
  };

  return (
    <Scaffold title="Modifier mon compte">
      <div style={{ padding: '12px 18px 24px', display: 'flex', flexDirection: 'column', gap: 14 }}>
        <ZenField hint="Prénom" value={firstName} onChange={setFirstName} icon={<MdPersonOutline size={24} />} error={errors.firstName} />
        <ZenField hint="Nom" value={lastName} onChange={setLastName} icon={<MdPersonOutline size={24} />} error={errors.lastName} />
        <ZenField hint="Email (facultatif)" value={email} onChange={setEmail} icon={<MdMailOutline size={24} />} error={errors.email} />
        <PhoneField dial={dial} phone={phone} onDial={setDial} onPhone={setPhone} error={errors.phone} />
        <PrimaryButton label="Enregistrer" onClick={save} />
      </div>
    </Scaffold>
  );
}

function ChangePasswordScreen() {
  const state = useAppState();
  const nav = useNav();
  const ui = useUi();
  const [current, setCurrent] = useState('');
  const [step, setStep] = useState<'current' | 'new'>('current');
  const [error, setError] = useState<string | null>(null);

  if (step === 'new') {
    return (
      <NewPasswordScreen
        title="Changer le mot de passe"
        onDone={async (password) => {
          try {
            await state.changePassword(current, password);
          } catch (e) {
            setError(errorMessage(e));
            setStep('current');
            return;
          }
          nav.pop();
          ui.showMessage('Mot de passe modifié.');
        }}
      />
    );
  }
  // Le mot de passe actuel est vérifié par le serveur avec le nouveau.
  const next = () => {
    if (current === '') {
      setError('Saisissez votre mot de passe actuel');
      return;
    }
    setError(null);
    setStep('new');
  };
  return (
    <Scaffold title="Changer le mot de passe">
      <div style={{ padding: '12px 18px 24px', display: 'flex', flexDirection: 'column', gap: 14 }}>
        <ZenField hint="Mot de passe actuel" value={current} onChange={setCurrent} icon={<MdLockOutline size={24} />} secret error={error} autoComplete="current-password" autoFocus />
        <PrimaryButton label="Continuer" onClick={next} />
      </div>
    </Scaffold>
  );
}

