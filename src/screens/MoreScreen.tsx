import type { ComponentType, ReactNode } from 'react';
import {
  MdChevronRight,
  MdCreditCard,
  MdEdit,
  MdFingerprint,
  MdHelpOutline,
  MdInfoOutline,
  MdLocalGasStation,
  MdLogout,
  MdManageAccounts,
  MdOutlineChat,
  MdOutlineContactPhone,
  MdOutlineDescription,
  MdOutlineHome,
  MdOutlinePin,
  MdOutlinePrivacyTip,
  MdOutlineShoppingBag,
  MdPhoneAndroid,
  MdVerified,
  MdVideocam,
  MdWarningAmber,
} from 'react-icons/md';

import { AppConfig } from '../config';
import { aboutText, privacyText, termsText } from '../data/legalContent';
import { useNav } from '../navigation';
import { CARDS_TAB, STATIONS_TAB, useAppState } from '../state/appState';
import { softShadow, ZenColors } from '../theme';
import { useUi } from '../ui';
import { openLink } from '../utils/links';
import { Avatar, confirmDialog, Switch } from '../widgets/common';
import { fullPhone, StatusPill } from '../widgets/kit';
import { BrandBar, Scaffold, useShellInset } from '../widgets/scaffold';
import { MyAccountScreen } from './AccountScreens';
import { MyAddressesScreen } from './AddressesScreen';
import { ComplaintsScreen, FaqScreen, SupportScreen, VideoDemosScreen } from './AssistanceScreens';
import { CertifyScreen } from './CertifyScreen';
import { LegalScreen } from './LegalScreen';
import { NotificationsScreen } from './NotificationsScreen';
import { AllOrdersScreen } from './OrdersScreen';

type Icon = ComponentType<{ size?: number; color?: string }>;

export function MoreScreen() {
  const state = useAppState();
  const nav = useNav();
  const ui = useUi();
  const inset = useShellInset();
  const push = (screen: ReactNode) => nav.push(screen);
  const account = state.account;

  const logout = async () => {
    const confirmed = await confirmDialog(ui, {
      title: 'Déconnexion',
      message: 'Voulez-vous vous déconnecter de ZenFamili ?',
      action: 'Déconnexion',
      destructive: true,
    });
    if (!confirmed) return;
    state.logout();
  };

  return (
    <Scaffold barHeight={74} back={false} bar={<BrandBar subtitle="Mon profil" onNotifications={() => nav.push(<NotificationsScreen />)} />}>
      <div style={{ padding: `6px 16px ${inset + 20}px` }}>
        {account && (
          <button
            type="button"
            className="tappable card"
            onClick={() => push(<MyAccountScreen />)}
            style={{ width: '100%', padding: 16, display: 'flex', alignItems: 'center', gap: 14, textAlign: 'left' }}
          >
            <Avatar name={`${account.firstName} ${account.lastName}`} size={58} />
            <span style={{ flex: 1, minWidth: 0 }}>
              <span className="clamp-1" style={{ display: 'block', fontSize: 18.5, fontWeight: 800 }}>
                {account.firstName} {account.lastName}
              </span>
              <span className="clamp-1" style={{ display: 'block', fontSize: 14.5, color: ZenColors.muted, margin: '1px 0 6px' }}>
                {account.email || fullPhone(account.dial, account.phone)}
              </span>
              {account.certification === 'verified' ? (
                <StatusPill label="Compte certifié" tone="green" />
              ) : account.certification === 'pending' ? (
                <StatusPill label="Certification en cours" tone="orange" />
              ) : (
                <StatusPill label="Non certifié" tone="grey" />
              )}
            </span>
            <span
              style={{
                width: 40,
                height: 40,
                borderRadius: 12,
                background: ZenColors.tint,
                color: ZenColors.blue,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <MdEdit size={20} />
            </span>
          </button>
        )}

        <Section title="Raccourcis">
          <Row icon={MdOutlineShoppingBag} label="Mes commandes" onClick={() => push(<AllOrdersScreen />)} />
          <Row icon={MdCreditCard} label="Mes cartes" onClick={() => state.setTab(CARDS_TAB)} />
          <Row icon={MdLocalGasStation} label="Nos stations" onClick={() => state.setTab(STATIONS_TAB)} />
          <Row icon={MdOutlineHome} label="Mes adresses" onClick={() => push(<MyAddressesScreen />)} />
        </Section>
        <Section title="Paramètres & Sécurité">
          <Row icon={MdManageAccounts} label="Mon compte" onClick={() => push(<MyAccountScreen />)} />
          <Row icon={MdVerified} label="Certifier mon compte" onClick={() => push(<CertifyScreen />)} />
          <SwitchRow icon={MdOutlinePin} label="Verrouillage par code PIN" value={state.pinLock} onChange={(v) => state.setPinLock(v)} />
          <SwitchRow icon={MdFingerprint} label="Verrouillage par empreinte" value={state.fingerprintLock} onChange={(v) => state.setFingerprintLock(v)} />
        </Section>
        <Section title="Assistance">
          <Row icon={MdHelpOutline} label="Aide - FAQ" onClick={() => push(<FaqScreen />)} />
          <Row icon={MdVideocam} label="Démo vidéo" onClick={() => push(<VideoDemosScreen />)} />
          <Row icon={MdWarningAmber} label="Réclamations" onClick={() => push(<ComplaintsScreen />)} />
          <Row icon={MdOutlineContactPhone} label="Nous contacter" onClick={() => push(<SupportScreen />)} />
          <Row
            icon={MdOutlineChat}
            label="Notre chaîne WhatsApp"
            onClick={() => openLink(ui, AppConfig.whatsAppChannelUrl, 'Lien de la chaîne WhatsApp à renseigner.')}
          />
        </Section>
        <Section title="Mentions légales">
          <Row icon={MdInfoOutline} label="À propos" onClick={() => push(<LegalScreen title="À propos" source={aboutText} />)} />
          <Row
            icon={MdOutlinePrivacyTip}
            label="Politique de confidentialité"
            onClick={() => push(<LegalScreen title="Politique de confidentialité" source={privacyText} />)}
          />
          <Row
            icon={MdOutlineDescription}
            label="Conditions d'utilisation"
            onClick={() => push(<LegalScreen title="Conditions d'utilisation" source={termsText} />)}
          />
          <Row icon={MdPhoneAndroid} label="Version" trailing={<span style={{ fontSize: 15, fontWeight: 700, color: ZenColors.muted }}>{AppConfig.appVersion}</span>} />
        </Section>
        <div style={{ height: 22 }} />
        <div className="card" style={{ overflow: 'hidden' }}>
          <Row icon={MdLogout} label="Déconnexion" danger onClick={logout} />
        </div>
      </div>
    </Scaffold>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div style={{ paddingTop: 22 }}>
      <div style={{ padding: '0 4px 10px', fontSize: 17, fontWeight: 800 }}>{title}</div>
      <div style={{ background: '#fff', border: `1px solid ${ZenColors.line}`, borderRadius: 20, boxShadow: softShadow, padding: '4px 0', overflow: 'hidden' }}>
        {children}
      </div>
    </div>
  );
}

function Row(props: { icon: Icon; label: string; onClick?: () => void; trailing?: ReactNode; danger?: boolean; checked?: boolean }) {
  const Icon = props.icon;
  const content = (
    <>
      <span className="icon-chip" style={props.danger ? { background: ZenColors.dangerTint, color: ZenColors.danger } : undefined}>
        <Icon size={21} />
      </span>
      <span style={{ flex: 1, minWidth: 0, fontSize: 16, fontWeight: 600, color: props.danger ? ZenColors.danger : ZenColors.ink }}>{props.label}</span>
      {props.trailing ?? (props.onClick && !props.danger && <MdChevronRight size={24} color={ZenColors.muted} />)}
    </>
  );
  const style = { width: '100%', minHeight: 58, padding: '8px 16px', display: 'flex', alignItems: 'center', gap: 14, textAlign: 'left' as const };
  return props.onClick ? (
    <button
      type="button"
      className="tappable"
      style={style}
      onClick={props.onClick}
      role={props.checked == null ? undefined : 'switch'}
      aria-checked={props.checked}
    >
      {content}
    </button>
  ) : (
    <div style={style}>{content}</div>
  );
}

function SwitchRow(props: { icon: Icon; label: string; value: boolean; onChange: (v: boolean) => void }) {
  return <Row icon={props.icon} label={props.label} checked={props.value} onClick={() => props.onChange(!props.value)} trailing={<Switch on={props.value} />} />;
}
