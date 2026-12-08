import { createContext, useContext, useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { MdArrowBack, MdClose, MdNotificationsNone, MdQrCodeScanner, MdSearch } from 'react-icons/md';

import { useLayer, useNav } from '../navigation';
import { useAppState } from '../state/appState';
import { ZenColors } from '../theme';
import { useUi } from '../ui';
import { RoundButton } from './common';

/** Hauteur de la barre d'onglets sous les écrans de l'accueil (0 ailleurs). */
export const ShellInsetContext = createContext(0);
export const useShellInset = () => useContext(ShellInsetContext);

/** Action « Payer » (scan du QR de caisse), fournie par les onglets. */
export const PayActionContext = createContext<(() => void) | null>(null);

/** Hauteur du bouton épinglé en bas (`BottomAction`). */
const BOTTOM_ACTION_HEIGHT = 92;

/** Équivalent du `Scaffold` + `AppBar` Flutter : la barre se détache par une ombre
 * dès que le contenu défile dessous. */
export function Scaffold(props: {
  title?: ReactNode;
  /** Remplace tout le contenu de la barre (barre de marque des onglets). */
  bar?: ReactNode;
  actions?: ReactNode;
  back?: boolean;
  centerTitle?: boolean;
  barHeight?: number;
  background?: string;
  bottom?: ReactNode;
  fab?: ReactNode;
  bodyStyle?: CSSProperties;
  /** `brand` : en-tête bleu ZenFamili, contenu en feuille arrondie (défaut dès qu'il y a une barre). */
  tone?: 'brand' | 'plain';
  children?: ReactNode;
}) {
  const { back = true, centerTitle = true, barHeight = 64, background = ZenColors.page } = props;
  const brand = (props.tone ?? (barHeight > 0 ? 'brand' : 'plain')) === 'brand';
  const [scrolled, setScrolled] = useState(false);
  const nav = useNav();
  const ui = useUi();
  const { isTop } = useLayer();
  const shellInset = useShellInset();
  const hasBottom = !!props.bottom;

  useEffect(() => {
    if (isTop) ui.setMessageInset(hasBottom ? BOTTOM_ACTION_HEIGHT : shellInset);
  }, [isTop, hasBottom, shellInset, ui]);

  const backButton = back && (
    <RoundButton label="Retour" onClick={nav.pop}>
      <MdArrowBack size={22} />
    </RoundButton>
  );

  return (
    <div className={`scaffold${brand ? ' brand' : ''}`} style={{ background: brand ? `linear-gradient(${ZenColors.blue} 0, ${ZenColors.blue} 160px, ${background} 160px)` : background }}>
      <header
        className={`app-bar${brand ? ' brand' : scrolled ? ' scrolled' : ''}`}
        style={{ height: barHeight, background: brand ? undefined : scrolled ? '#fff' : background }}
      >
        {props.bar ??
          (centerTitle ? (
            <div className="app-bar-centered">
              <div className="app-bar-side">{backButton}</div>
              <div className="app-bar-title">{props.title}</div>
              <div className="app-bar-side app-bar-actions">{props.actions}</div>
            </div>
          ) : (
            <div className="app-bar-row" style={{ paddingLeft: back ? 14 : 18 }}>
              {backButton}
              {back && <div style={{ width: 12 }} />}
              <div className="app-bar-title" style={{ flex: 1, textAlign: 'left' }}>
                {props.title}
              </div>
              <div className="app-bar-actions">{props.actions}</div>
            </div>
          ))}
      </header>
      <main className="scaffold-body" style={brand ? { background, ...props.bodyStyle } : props.bodyStyle} onScroll={(e) => setScrolled(e.currentTarget.scrollTop > 0)}>
        {props.children}
      </main>
      {props.bottom}
      {props.fab && (
        <div className="fab-slot" style={{ bottom: 16 + (hasBottom ? BOTTOM_ACTION_HEIGHT : shellInset) }}>
          {props.fab}
        </div>
      )}
    </div>
  );
}

/** En-tête des onglets : logo, nom de l'onglet, puis Payer par QR et notifications (sur fond bleu). */
export function BrandBar(props: { subtitle: string; onNotifications: () => void }) {
  const onPay = useContext(PayActionContext);
  return (
    <div className="app-bar-row" style={{ padding: '0 16px 0 18px' }}>
      <span style={{ width: 44, height: 44, borderRadius: '50%', background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <img src="assets/images/logo_ring.png" alt="" width={34} height={34} />
      </span>
      <div style={{ width: 12 }} />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <span style={{ fontSize: 13, fontWeight: 700, opacity: 0.8, letterSpacing: 0.3 }}>ZenFamili</span>
        <span className="clamp-1" style={{ fontSize: 22, fontWeight: 800, lineHeight: 1.15 }}>
          {props.subtitle}
        </span>
      </div>
      {onPay && (
        <RoundButton glass label="Payer par QR" onClick={onPay}>
          <MdQrCodeScanner size={22} />
        </RoundButton>
      )}
      <div style={{ width: 10 }} />
      <NotificationsButton glass onClick={props.onNotifications} />
    </div>
  );
}

/** Cloche ronde avec une pastille quand des notifications sont non lues. */
export function NotificationsButton(props: { onClick: () => void; glass?: boolean }) {
  const unread = useAppState().unreadCount;
  return (
    <RoundButton glass={props.glass} label={unread > 0 ? `Notifications (${unread} non lues)` : 'Notifications'} onClick={props.onClick}>
      <MdNotificationsNone size={23} />
      {unread > 0 && <span className="badge-dot" />}
    </RoundButton>
  );
}

/** Page avec une loupe dans la barre de titre : le corps reçoit le texte
 * recherché, en minuscules. */
export function SearchScaffold(props: {
  title: string;
  subtitle?: string;
  background?: string;
  fab?: ReactNode;
  children: (query: string) => ReactNode;
}) {
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState('');
  return (
    <Scaffold
      background={props.background}
      fab={props.fab}
      centerTitle={!searching}
      title={
        searching ? (
          <input
            className="search-input"
            autoFocus
            placeholder="Rechercher…"
            aria-label="Rechercher"
            onChange={(e) => setQuery(e.target.value.trim().toLowerCase())}
          />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <span>{props.title}</span>
            {props.subtitle && <span style={{ fontSize: 12.5, fontWeight: 600, opacity: 0.75 }}>{props.subtitle}</span>}
          </div>
        )
      }
      actions={
        <>
          <div style={{ width: 8 }} />
          <RoundButton
            label={searching ? 'Fermer la recherche' : 'Rechercher'}
            onClick={() => {
              setSearching(!searching);
              setQuery('');
            }}
          >
            {searching ? <MdClose size={22} /> : <MdSearch size={22} />}
          </RoundButton>
        </>
      }
    >
      {props.children(query)}
    </Scaffold>
  );
}
