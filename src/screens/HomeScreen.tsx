import { useEffect, useRef, useState, type ComponentType, type ReactNode } from 'react';
import {
  MdAdd,
  MdChevronRight,
  MdHistory,
  MdLocalGasStation,
  MdOutlineVisibility,
  MdOutlineVisibilityOff,
  MdPhoneIphone,
  MdQrCodeScanner,
  MdSearch,
} from 'react-icons/md';

import * as MockData from '../data/mockData';
import type { Category } from '../models';
import { useNav } from '../navigation';
import { ORDERS_TAB, STATIONS_TAB, useAppState } from '../state/appState';
import { ZenColors } from '../theme';
import { useUi } from '../ui';
import { money, spacedCardNumber } from '../utils/format';
import { Avatar, PrimaryButton, RoundButton, SectionHead, useSize } from '../widgets/common';
import { NotificationsButton, Scaffold, useShellInset } from '../widgets/scaffold';
import { ZenCardThumbnail } from '../widgets/ZenCardView';
import { CardOrderBanner, OrderCardScreen } from './CardOrderScreens';
import { AllCategoriesScreen, openCategory } from './CatalogScreens';
import { TransactionsScreen } from './HistoryScreens';
import { NotificationsScreen } from './NotificationsScreen';
import { openAddCard } from './PaymentSheets';
import { PlaceCard, showPlaceSheet } from './PlaceViews';
import { useStartQrPayment } from './QrPayScreens';
import { RechargeScreen } from './RechargeScreen';
import { SearchScreen } from './SearchScreen';

/** Recouvrement des actions rapides sur l'en-tête bleu. */
const OVERLAP = 52;

export function HomeScreen() {
  const state = useAppState();
  const nav = useNav();
  const ui = useUi();
  const inset = useShellInset();
  const nearby = MockData.places.slice(0, 6);
  return (
    <Scaffold bar={<div />} barHeight={0} back={false}>
      <HomeHeader />
      <div style={{ padding: `0 16px ${inset + 24}px`, marginTop: -OVERLAP, position: 'relative' }}>
        <QuickActions />
        {!state.primaryCard && (
          <>
            <div style={{ height: 16 }} />
            <NoCardPanel />
          </>
        )}
        <div style={{ height: 24 }} />
        <SectionHead title="Services" action="Tout voir" onAction={() => nav.push(<AllCategoriesScreen />)} />
        <CategoryIcons />
        <div style={{ height: 24 }} />
        <SectionHead title="Offres du moment" />
        <PromoCarousel />
        <div style={{ height: 14 }} />
        <SectionHead title="Stations proches" action="Voir la carte" onAction={() => state.setTab(STATIONS_TAB)} />
        <div className="h-scroll">
          {nearby.map((p) => (
            <PlaceCard key={p.id} place={p} onClick={() => showPlaceSheet(ui, p)} />
          ))}
        </div>
      </div>
    </Scaffold>
  );
}

/** En-tête bleu : salutation, Payer, notifications, puis le solde masquable de la ZenCard. */
function HomeHeader() {
  const state = useAppState();
  const nav = useNav();
  const pay = useStartQrPayment();
  const [shown, setShown] = useState(false);
  const firstName = state.account?.firstName ?? '';
  const card = state.primaryCard;
  return (
    <div
      style={{
        position: 'relative',
        padding: `16px 18px ${OVERLAP + 24}px`,
        borderRadius: '0 0 30px 30px',
        overflow: 'hidden',
        color: '#fff',
        background: `linear-gradient(150deg, ${ZenColors.blue} 0%, ${ZenColors.blueDeep} 100%)`,
      }}
    >
      {/* Halos ZenFamili. */}
      <div aria-hidden style={{ position: 'absolute', right: -70, top: -90, width: 240, height: 240, borderRadius: '50%', background: 'radial-gradient(circle, rgba(139,198,58,.5), rgba(139,198,58,0) 70%)' }} />
      <div aria-hidden style={{ position: 'absolute', left: -60, bottom: -110, width: 220, height: 220, borderRadius: '50%', background: 'rgba(255,255,255,.07)' }} />
      <div style={{ position: 'relative' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Avatar name={`${firstName} ${state.account?.lastName ?? ''}`} size={46} light />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 13.5, fontWeight: 600, opacity: 0.8 }}>Bonjour 👋</div>
            <div className="clamp-1" style={{ fontSize: 18.5, fontWeight: 800 }}>
              {firstName}
            </div>
          </div>
          <RoundButton glass label="Rechercher" onClick={() => nav.push(<SearchScreen />)}>
            <MdSearch size={22} />
          </RoundButton>
          <RoundButton glass label="Payer par QR" onClick={pay}>
            <MdQrCodeScanner size={22} />
          </RoundButton>
          <NotificationsButton glass onClick={() => nav.push(<NotificationsScreen />)} />
        </div>
        <div style={{ height: 24 }} />
        {card ? (
          <>
            <div style={{ display: 'flex', alignItems: 'center', fontSize: 14, fontWeight: 600 }}>
              <span style={{ opacity: 0.85 }}>Solde ZenCard</span>
              <span style={{ opacity: 0.6, margin: '0 6px' }}>·</span>
              <span style={{ opacity: 0.85, letterSpacing: 1 }}>•••• {spacedCardNumber(card.number).slice(-4)}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 4 }}>
              <span style={{ fontSize: 32, fontWeight: 800, letterSpacing: -0.3 }}>
                {shown ? money(card.balance) : '• • • • •'}
                <span style={{ fontSize: 16, fontWeight: 700, opacity: 0.85 }}> XOF</span>
              </span>
              <button
                type="button"
                onClick={() => setShown(!shown)}
                aria-label={shown ? 'Masquer le solde' : 'Afficher le solde'}
                style={{
                  height: 34,
                  padding: '0 12px',
                  borderRadius: 999,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  background: 'rgba(255,255,255,.16)',
                  border: '1px solid rgba(255,255,255,.24)',
                  color: '#fff',
                  fontSize: 13,
                  fontWeight: 700,
                }}
              >
                {shown ? <MdOutlineVisibilityOff size={18} /> : <MdOutlineVisibility size={18} />}
                <span>{shown ? 'Masquer' : 'Afficher'}</span>
              </button>
            </div>
            <div className="clamp-1" style={{ fontSize: 13.5, fontWeight: 500, opacity: 0.8, marginTop: 2 }}>
              {card.fuelType}
            </div>
          </>
        ) : (
          <div style={{ fontSize: 27, fontWeight: 800, lineHeight: 1.15, letterSpacing: -0.3 }}>
            Tout ZENER,
            <br />
            dans votre poche
          </div>
        )}
      </div>
    </div>
  );
}

/** Rangée d'actions rapides, sur une carte blanche qui chevauche l'en-tête. */
function QuickActions() {
  const state = useAppState();
  const nav = useNav();
  const pay = useStartQrPayment();
  const card = state.primaryCard;
  const actions: { label: string; icon: ComponentType<{ size?: number }>; onClick: () => void; accent?: boolean }[] = [
    { label: 'Payer', icon: MdQrCodeScanner, onClick: pay, accent: true },
    card
      ? { label: 'Recharger', icon: MdAdd, onClick: () => nav.push(<RechargeScreen card={card} />) }
      : { label: 'Ma carte', icon: MdAdd, onClick: () => nav.push(<OrderCardScreen />) },
    card
      ? { label: 'Historique', icon: MdHistory, onClick: () => nav.push(<TransactionsScreen card={card} />) }
      : { label: 'Commandes', icon: MdHistory, onClick: () => state.setTab(ORDERS_TAB) },
    { label: 'Stations', icon: MdLocalGasStation, onClick: () => state.setTab(STATIONS_TAB) },
  ];
  return (
    <div className="card" style={{ padding: '16px 6px 14px', borderRadius: 24, boxShadow: '0 14px 34px rgba(16,42,74,.12)', display: 'flex' }}>
      {actions.map((a) => {
        const Icon = a.icon;
        return (
          <button
            key={a.label}
            type="button"
            className="tappable"
            onClick={a.onClick}
            style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', alignItems: 'center' }}
          >
            <span
              style={{
                width: 54,
                height: 54,
                borderRadius: 18,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: a.accent ? `linear-gradient(135deg, ${ZenColors.green}, ${ZenColors.greenDeep})` : ZenColors.tint,
                color: a.accent ? '#fff' : ZenColors.blue,
                boxShadow: a.accent ? '0 8px 18px rgba(94,154,28,.35)' : undefined,
              }}
            >
              <Icon size={26} />
            </span>
            <span className="clamp-1" style={{ marginTop: 8, fontSize: 13.5, fontWeight: 700, color: ZenColors.ink, maxWidth: '100%' }}>
              {a.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** Accueil sans carte : encart de commande, ou état de la commande en cours. */
function NoCardPanel() {
  const state = useAppState();
  const nav = useNav();
  const ui = useUi();
  const pending = state.pendingCardOrders[0];
  if (pending) {
    return (
      <div className="card" style={{ padding: 6 }}>
        <CardOrderBanner order={pending}>
          <span style={{ display: 'block', fontSize: 13.5, color: ZenColors.blue, fontWeight: 700, marginTop: 2 }}>Voir le suivi</span>
        </CardOrderBanner>
      </div>
    );
  }
  const from = Math.min(...MockData.cardTypes.map((t) => t.price));
  return (
    <div className="card" style={{ padding: 18, borderRadius: 26 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        <ZenCardThumbnail width={104} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 19, fontWeight: 800, lineHeight: 1.2 }}>Commandez votre ZenCard</div>
          <div style={{ fontSize: 15, fontWeight: 700, color: ZenColors.blue, marginTop: 2 }}>à partir de {money(from)} F</div>
          <div style={{ fontSize: 13.5, color: ZenColors.muted }}>Payée par mobile money, retirée en Oasis</div>
        </div>
      </div>
      <div style={{ height: 16 }} />
      <PrimaryButton label="Commander ma ZenCard" onClick={() => nav.push(<OrderCardScreen />)} />
      <button
        type="button"
        className="text-button"
        style={{ width: '100%', justifyContent: 'center', fontSize: 15.5, fontWeight: 700, marginTop: 6 }}
        onClick={() => openAddCard(ui)}
      >
        J'ai déjà une carte
      </button>
    </div>
  );
}

/** Pictogramme d'une catégorie, ou visuel par défaut. */
export function CategoryIcon({ category, size }: { category: Category; size: number }) {
  if (category.icon) return <img src={category.icon} alt="" width={size} height={size} style={{ objectFit: 'contain' }} />;
  if (category.cardOrder) return <ZenCardThumbnail width={size} />;
  return <MdPhoneIphone size={size * 0.8} color={ZenColors.blue} />;
}

/** Catégories en icônes, quatre par ligne, dans une carte blanche. */
function CategoryIcons() {
  const nav = useNav();
  return (
    <div className="card" style={{ padding: '16px 8px 6px', borderRadius: 24, display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', columnGap: 4, rowGap: 14 }}>
      {MockData.categories.map((c) => (
        <button
          key={c.title}
          type="button"
          className="tappable"
          onClick={() => openCategory(nav, c)}
          style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', minWidth: 0, paddingBottom: 8 }}
        >
          <span
            style={{
              width: 58,
              height: 58,
              borderRadius: '50%',
              background: ZenColors.page,
              border: `1px solid ${ZenColors.line}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <CategoryIcon category={c} size={38} />
          </span>
          <span className="clamp-2" style={{ marginTop: 7, fontSize: 12.5, fontWeight: 700, lineHeight: 1.2, textAlign: 'center', color: ZenColors.ink }}>
            {c.title}
          </span>
        </button>
      ))}
    </div>
  );
}

/** Toutes les catégories avec leur description, deux par ligne. */
export function CategoryGrid() {
  const nav = useNav();
  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', columnGap: 12, rowGap: 12 }}>
      {MockData.categories.map((c) => (
        <button
          key={c.title}
          type="button"
          className="tappable card"
          aria-label={c.title}
          onClick={() => openCategory(nav, c)}
          style={{ padding: 14, textAlign: 'left', display: 'flex', flexDirection: 'column', alignItems: 'flex-start', minWidth: 0 }}
        >
          <span
            style={{
              width: 58,
              height: 58,
              borderRadius: 18,
              background: ZenColors.page,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <CategoryIcon category={c} size={40} />
          </span>
          <span style={{ height: 12 }} />
          <span className="clamp-2" style={{ fontSize: 16, fontWeight: 800, lineHeight: 1.2, color: ZenColors.ink }}>
            {c.title}
          </span>
          <span className="clamp-2" style={{ marginTop: 3, fontSize: 13, fontWeight: 500, lineHeight: 1.3, color: ZenColors.muted }}>
            {c.subtitle}
          </span>
          <span style={{ flex: 1, minHeight: 10 }} />
          <span
            style={{
              alignSelf: 'flex-end',
              width: 32,
              height: 32,
              borderRadius: '50%',
              background: ZenColors.tint,
              color: ZenColors.blue,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <MdChevronRight size={22} />
          </span>
        </button>
      ))}
    </div>
  );
}

/** Encarts des enseignes : ouvrent leur catalogue. */
function PromoCarousel() {
  const nav = useNav();
  const open = (brand: 'bonici' | 'daba') => {
    const category = MockData.categories.find((c) => c.brand === brand);
    if (category) openCategory(nav, category);
  };
  return (
    <Carousel
      slides={[
        <BrandSlide
          key="bonici"
          title="Bonici"
          text="Pizzas, burgers, chawarmas et plats locaux, livrés chez vous"
          image="assets/images/cat_bonici.png"
          colors={[ZenColors.cardNavy, ZenColors.blue]}
          action="Commander"
          onClick={() => open('bonici')}
        />,
        <BrandSlide
          key="daba"
          title="Boutiques Daba"
          text="Poulets, gésiers, ailes et produits avicoles"
          image="assets/images/cat_daba.png"
          colors={['#2F6B1F', ZenColors.green]}
          action="Découvrir"
          onClick={() => open('daba')}
        />,
        <BrandSlide
          key="zencard"
          title="ZenCard"
          text="Payez en un scan dans toutes les Oasis, Bonici et Daba"
          image="assets/images/logo_ring.png"
          colors={[ZenColors.blueDeep, ZenColors.greenDeep]}
        />,
      ]}
    />
  );
}

/** Bandeau défilant automatiquement toutes les 5 s, avec points de pagination. */
export function Carousel({ slides, height }: { slides: ReactNode[]; height?: number }) {
  const scroller = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState(0);
  const pageRef = useRef(0);
  const count = slides.length;
  const [box, size] = useSize<HTMLDivElement>();

  useEffect(() => {
    const timer = window.setInterval(() => {
      const el = scroller.current;
      if (!el || el.clientWidth === 0) return;
      el.scrollTo({ left: ((pageRef.current + 1) % count) * el.clientWidth, behavior: 'smooth' });
    }, 5000);
    return () => window.clearInterval(timer);
  }, [count]);

  const onScroll = () => {
    const el = scroller.current;
    if (!el || el.clientWidth === 0) return;
    const i = Math.round(el.scrollLeft / el.clientWidth);
    if (i !== pageRef.current) {
      pageRef.current = i;
      setPage(i);
    }
  };

  return (
    <div>
      <div
        ref={box}
        style={{ position: 'relative', height: height ?? Math.max(150, (size.width * 380) / 883), borderRadius: 24, overflow: 'hidden', flexShrink: 0 }}
      >
        <div ref={scroller} className="carousel" onScroll={onScroll}>
          {slides}
        </div>
      </div>
      <div style={{ display: 'flex', justifyContent: 'center', paddingTop: 10 }}>
        {Array.from({ length: count }, (_, i) => (
          <span
            key={i}
            style={{
              width: i === page ? 22 : 7,
              height: 7,
              margin: '0 3px',
              borderRadius: 4,
              background: i === page ? ZenColors.blue : '#C9D3DD',
              transition: 'width 250ms, background-color 250ms',
            }}
          />
        ))}
      </div>
    </div>
  );
}

export function BrandSlide(props: {
  title: string;
  text: string;
  colors: [string, string];
  image?: string;
  action?: string;
  onClick?: () => void;
}) {
  return (
    <div
      style={{
        position: 'relative',
        overflow: 'hidden',
        padding: '18px 20px',
        background: `linear-gradient(120deg, ${props.colors[0]}, ${props.colors[1]})`,
        display: 'flex',
        alignItems: 'center',
        color: '#fff',
      }}
    >
      <div
        aria-hidden
        style={{ position: 'absolute', right: -40, bottom: -60, width: 190, height: 190, borderRadius: '50%', background: 'rgba(255,255,255,.12)' }}
      />
      <div style={{ position: 'relative', flex: 1, minWidth: 0, paddingRight: 12 }}>
        <div style={{ fontSize: 22, fontWeight: 800 }}>{props.title}</div>
        <div className="clamp-2" style={{ fontSize: 14.5, fontWeight: 500, lineHeight: 1.35, opacity: 0.92, marginTop: 4 }}>
          {props.text}
        </div>
        {props.action && props.onClick && (
          <button
            type="button"
            onClick={props.onClick}
            style={{
              marginTop: 12,
              padding: '8px 16px',
              borderRadius: 999,
              background: '#fff',
              color: props.colors[0],
              fontSize: 14,
              fontWeight: 800,
            }}
          >
            {props.action}
          </button>
        )}
      </div>
      {props.image && (
        <span
          style={{
            position: 'relative',
            width: 92,
            height: 92,
            flexShrink: 0,
            borderRadius: 28,
            background: 'rgba(255,255,255,.95)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 10px 24px rgba(0,0,0,.18)',
          }}
        >
          <img src={props.image} alt="" width={64} height={64} style={{ objectFit: 'contain' }} />
        </span>
      )}
    </div>
  );
}
