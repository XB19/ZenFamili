import { useEffect, useState, type ReactNode } from 'react';
import { MdLockOutline, MdMailOutline, MdPersonOutline, MdPhoneIphone } from 'react-icons/md';

import { errorMessage } from '../api/client';
import * as Constants from '../data/constants';
import { termsText } from '../data/legalContent';
import { useNav } from '../navigation';
import { useAppState } from '../state/appState';
import { ZenColors } from '../theme';
import { useUi } from '../ui';
import { BrandName, Checkbox, PrimaryButton, ZenField } from '../widgets/common';
import { fullPhone, OtpInput, PhoneField, PHONE_LENGTH } from '../widgets/kit';
import { Scaffold } from '../widgets/scaffold';
import { LegalScreen } from './LegalScreen';

/** Règle du serveur (`/api/auth/register`). */
const MIN_PASSWORD = 8;
const CODE_LENGTH = 6;
const RESEND_S = 60;

const validEmail = (email: string) => email === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

function passwordErrors(password: string, confirm: string) {
  return {
    password: password.length < MIN_PASSWORD ? `Au moins ${MIN_PASSWORD} caractères` : undefined,
    confirm: confirm !== password ? 'Les mots de passe ne correspondent pas' : undefined,
  };
}

function Form(props: { children: ReactNode; onSubmit: () => void }) {
  return (
    <form
      style={{ padding: '8px 20px 24px', display: 'flex', flexDirection: 'column', gap: 14 }}
      onSubmit={(e) => {
        e.preventDefault();
        props.onSubmit();
      }}
    >
      {props.children}
      {/* Entrée au clavier = bouton principal. */}
      <button type="submit" hidden />
    </form>
  );
}

function Lead({ title, text }: { title: string; text?: string }) {
  return (
    <div style={{ padding: '4px 20px 16px' }}>
      <div style={{ fontSize: 27, fontWeight: 800, letterSpacing: -0.2 }}>{title}</div>
      {text && <div style={{ fontSize: 15.5, lineHeight: 1.45, color: ZenColors.muted, marginTop: 6 }}>{text}</div>}
    </div>
  );
}

/** Premier lancement, et après « Déconnexion ». */
export function WelcomeScreen() {
  const nav = useNav();
  return (
    <Scaffold back={false} bar={<div />} barHeight={0} background="#fff">
      <div style={{ flex: 1, minHeight: 640, display: 'flex', flexDirection: 'column', background: ZenColors.night }}>
        <div
          style={{
            position: 'relative',
            flex: 1,
            minHeight: 300,
            background: `${ZenColors.night} url(assets/images/hero_oasis.jpg) 42% 0% / auto 150% no-repeat`,
          }}
        >
          <div
            aria-hidden
            style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, background: 'linear-gradient(180deg, rgba(7,28,48,.45), rgba(7,28,48,.05) 45%, rgba(7,28,48,.35))' }}
          />
          <div
            style={{
              position: 'absolute',
              top: 18,
              left: 18,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '6px 14px 6px 6px',
              borderRadius: 999,
              background: 'rgba(255,255,255,.94)',
              boxShadow: '0 6px 18px rgba(0,0,0,.15)',
            }}
          >
            <img src="assets/images/logo_ring.png" alt="" width={32} height={32} />
            <BrandName size={18} />
          </div>
        </div>
        <div
          style={{
            position: 'relative',
            marginTop: -34,
            padding: '30px 22px 24px',
            background: '#fff',
            borderRadius: '32px 32px 0 0',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
          }}
        >
          <div style={{ display: 'flex', gap: 6 }}>
            <span style={{ width: 22, height: 7, borderRadius: 4, background: ZenColors.blue }} />
            <span style={{ width: 7, height: 7, borderRadius: 4, background: ZenColors.green }} />
            <span style={{ width: 7, height: 7, borderRadius: 4, background: '#C9D3DD' }} />
          </div>
          <div style={{ height: 20 }} />
          <div style={{ fontSize: 28, fontWeight: 800, lineHeight: 1.18, letterSpacing: -0.3 }}>
            Toute la famille ZENER
            <br />
            dans une application
          </div>
          <div style={{ height: 12 }} />
          <div style={{ fontSize: 15.5, color: ZenColors.muted, lineHeight: 1.5, maxWidth: 340 }}>
            Payez avec votre ZenCard, rechargez-la par mobile money et commandez chez Bonici et Daba, en livraison ou à emporter.
          </div>
          <div style={{ height: 26 }} />
          <PrimaryButton label="Créer un compte" onClick={() => nav.push(<RegisterScreen />)} />
          <div style={{ height: 12 }} />
          <button
            type="button"
            className="secondary-button"
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}
            onClick={() => nav.push(<LoginScreen />)}
          >
            <MdPhoneIphone size={21} />
            <span>J'ai déjà un compte</span>
          </button>
        </div>
      </div>
    </Scaffold>
  );
}

export function RegisterScreen() {
  const state = useAppState();
  const nav = useNav();
  const ui = useUi();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [dial, setDial] = useState(Constants.countries[0].dial);
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [accepted, setAccepted] = useState(false);
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const e = {
      firstName: firstName.trim() === '' ? 'Renseignez votre prénom' : undefined,
      lastName: lastName.trim() === '' ? 'Renseignez votre nom' : undefined,
      phone: phone.length !== PHONE_LENGTH ? 'Numéro de téléphone invalide' : undefined,
      email: validEmail(email.trim()) ? undefined : 'Adresse email invalide',
      ...passwordErrors(password, confirm),
    };
    setErrors(e);
    if (Object.values(e).some(Boolean)) return;
    if (!accepted) {
      ui.showMessage("Acceptez les conditions d'utilisation pour continuer.");
      return;
    }
    if (busy) return;
    setBusy(true);
    let devCode: string | undefined;
    try {
      devCode = await state.register({ firstName: firstName.trim(), lastName: lastName.trim(), dial, phone, email: email.trim(), password });
    } catch (err) {
      setErrors({ phone: errorMessage(err) });
      return;
    } finally {
      setBusy(false);
    }
    nav.push(
      <VerifyPhoneScreen
        dial={dial}
        phone={phone}
        devCode={devCode}
        verify={(code) => state.verifyRegistration(dial, phone, code)}
        resend={() => state.resendCode(dial, phone)}
        onVerified={() => {
          nav.popToRoot();
          ui.showMessage(`Bienvenue sur ZenFamili, ${firstName.trim()} !`);
        }}
      />,
    );
  };

  return (
    <Scaffold title="Créer un compte">
      <Lead title="Vos informations" text="Votre ZenCard pourra être liée au compte ensuite." />
      <Form onSubmit={submit}>
        <ZenField hint="Prénom" value={firstName} onChange={setFirstName} icon={<MdPersonOutline size={24} />} error={errors.firstName} autoComplete="given-name" />
        <ZenField hint="Nom" value={lastName} onChange={setLastName} icon={<MdPersonOutline size={24} />} error={errors.lastName} autoComplete="family-name" />
        <PhoneField dial={dial} phone={phone} onDial={setDial} onPhone={setPhone} error={errors.phone} />
        <ZenField hint="Email (facultatif)" value={email} onChange={setEmail} icon={<MdMailOutline size={24} />} error={errors.email} autoComplete="email" />
        <ZenField hint="Mot de passe" value={password} onChange={setPassword} icon={<MdLockOutline size={24} />} secret error={errors.password} autoComplete="new-password" />
        <ZenField hint="Confirmer le mot de passe" value={confirm} onChange={setConfirm} icon={<MdLockOutline size={24} />} secret error={errors.confirm} autoComplete="new-password" />
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '4px 2px' }}>
          <button type="button" role="checkbox" aria-checked={accepted} aria-label="J'accepte les conditions d'utilisation" onClick={() => setAccepted(!accepted)} style={{ padding: 6 }}>
            <Checkbox checked={accepted} />
          </button>
          <span style={{ fontSize: 15 }}>
            J'accepte les{' '}
            <button type="button" className="link-button" style={{ padding: 0 }} onClick={() => nav.push(<LegalScreen title="Conditions d'utilisation" source={termsText} />)}>
              conditions d'utilisation
            </button>
          </span>
        </div>
        <PrimaryButton label="Continuer" onClick={submit} />
      </Form>
    </Scaffold>
  );
}

/** Code à 6 chiffres reçu par SMS, renvoyable après 60 s. `verify` le contrôle auprès du
 * serveur ; `devCode` n'existe que sur un serveur de test (`OTP_EXPOSE=true`). */
export function VerifyPhoneScreen(props: {
  dial: string;
  phone: string;
  devCode?: string;
  verify: (code: string) => Promise<void>;
  resend: () => Promise<string | undefined>;
  onVerified: () => void;
}) {
  const nav = useNav();
  const ui = useUi();
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [left, setLeft] = useState(RESEND_S);
  const [sent, setSent] = useState(0);
  const [devCode, setDevCode] = useState(props.devCode);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    ui.showMessage(devCode ? `Code envoyé par SMS (serveur de test : ${devCode}).` : 'Code envoyé par SMS.');
    setLeft(RESEND_S);
    const timer = window.setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [sent, ui]);

  const resend = async () => {
    setCode('');
    try {
      setDevCode(await props.resend());
      setSent(sent + 1);
    } catch (e) {
      setError(errorMessage(e));
    }
  };

  const validate = async () => {
    if (code.length !== CODE_LENGTH) {
      setError('Saisissez les 6 chiffres du code.');
      return;
    }
    if (busy) return;
    setBusy(true);
    try {
      await props.verify(code);
      props.onVerified();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Scaffold title="Vérification du numéro">
      <Lead title="Code de vérification" text={`Saisissez le code envoyé par SMS au ${fullPhone(props.dial, props.phone)}.`} />
      <Form onSubmit={validate}>
        <OtpInput
          length={CODE_LENGTH}
          value={code}
          onChange={(v) => {
            setCode(v);
            setError(null);
          }}
        />
        {error && <div className="field-error" style={{ padding: 0 }}>{error}</div>}
        <div style={{ textAlign: 'center', fontSize: 15, color: ZenColors.inkSoft }}>
          {left > 0 ? (
            `Renvoyer le code dans ${left} s`
          ) : (
            <button type="button" className="link-button" onClick={resend}>
              Renvoyer le code
            </button>
          )}
        </div>
        <PrimaryButton label="Valider" onClick={code.length === CODE_LENGTH ? validate : undefined} />
        <button type="button" className="text-button" style={{ alignSelf: 'center', fontSize: 16 }} onClick={nav.pop}>
          Modifier le numéro
        </button>
      </Form>
    </Scaffold>
  );
}

export function LoginScreen() {
  const state = useAppState();
  const nav = useNav();
  const [dial, setDial] = useState(Constants.countries[0].dial);
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (phone.length !== PHONE_LENGTH || password === '') {
      setError('Renseignez votre numéro et votre mot de passe.');
      return;
    }
    if (busy) return;
    setBusy(true);
    try {
      await state.login(dial, phone, password);
      nav.popToRoot();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Scaffold title="Connexion">
      <Lead title="Bon retour !" text="Connectez-vous avec votre numéro de téléphone." />
      <Form onSubmit={submit}>
        <PhoneField dial={dial} phone={phone} onDial={setDial} onPhone={setPhone} />
        <ZenField hint="Mot de passe" value={password} onChange={setPassword} icon={<MdLockOutline size={24} />} secret autoComplete="current-password" />
        {error && <div className="field-error" style={{ padding: 0 }}>{error}</div>}
        <button type="button" className="link-button" style={{ alignSelf: 'flex-end' }} onClick={() => nav.push(<ForgotPasswordScreen />)}>
          Mot de passe oublié ?
        </button>
        <PrimaryButton label={busy ? 'Connexion…' : 'Se connecter'} onClick={submit} />
        <div style={{ textAlign: 'center', fontSize: 15 }}>
          Pas encore de compte ?{' '}
          <button type="button" className="link-button" onClick={() => nav.push(<RegisterScreen />)}>
            Créer un compte
          </button>
        </div>
      </Form>
    </Scaffold>
  );
}

/** 1. téléphone → code SMS ; 2. nouveau mot de passe → retour à Connexion. */
function ForgotPasswordScreen() {
  const state = useAppState();
  const nav = useNav();
  const ui = useUi();
  const [dial, setDial] = useState(Constants.countries[0].dial);
  const [phone, setPhone] = useState('');
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    if (phone.length !== PHONE_LENGTH) {
      setError('Numéro de téléphone invalide');
      return;
    }
    let devCode: string | undefined;
    try {
      devCode = await state.forgotPassword(dial, phone);
    } catch (e) {
      setError(errorMessage(e));
      return;
    }
    // Le code est contrôlé par le serveur avec le nouveau mot de passe.
    let code = '';
    nav.push(
      <VerifyPhoneScreen
        dial={dial}
        phone={phone}
        devCode={devCode}
        verify={async (c) => {
          code = c;
        }}
        resend={() => state.forgotPassword(dial, phone)}
        onVerified={() =>
          nav.push(
            <NewPasswordScreen
              onDone={async (password) => {
                try {
                  await state.resetPassword(dial, phone, code, password);
                } catch (e) {
                  ui.showMessage(errorMessage(e));
                  nav.pop();
                  return;
                }
                nav.popN(3);
                ui.showMessage('Mot de passe modifié.');
              }}
            />,
          )
        }
      />,
    );
  };

  return (
    <Scaffold title="Mot de passe oublié">
      <Lead title="Réinitialiser le mot de passe" text="Nous vous envoyons un code par SMS pour vérifier votre numéro." />
      <Form onSubmit={submit}>
        <PhoneField dial={dial} phone={phone} onDial={setDial} onPhone={setPhone} error={error} autoFocus />
        <PrimaryButton label="Recevoir le code" onClick={submit} />
      </Form>
    </Scaffold>
  );
}

export function NewPasswordScreen(props: { onDone: (password: string) => void; title?: string }) {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const submit = () => {
    const e = passwordErrors(password, confirm);
    setErrors(e);
    if (e.password || e.confirm) return;
    props.onDone(password);
  };
  return (
    <Scaffold title={props.title ?? 'Nouveau mot de passe'}>
      <Lead title="Nouveau mot de passe" text={`Au moins ${MIN_PASSWORD} caractères.`} />
      <Form onSubmit={submit}>
        <ZenField hint="Nouveau mot de passe" value={password} onChange={setPassword} icon={<MdLockOutline size={24} />} secret error={errors.password} autoComplete="new-password" />
        <ZenField hint="Confirmer le mot de passe" value={confirm} onChange={setConfirm} icon={<MdLockOutline size={24} />} secret error={errors.confirm} autoComplete="new-password" />
        <PrimaryButton label="Enregistrer" onClick={submit} />
      </Form>
    </Scaffold>
  );
}

export { passwordErrors, validEmail, MIN_PASSWORD };
