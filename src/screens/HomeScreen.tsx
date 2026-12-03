import { useEffect, useRef, useState, type ComponentType, type ReactNode } from 'react';
import {
  MdAdd,
  MdChevronRight,
  MdHistory,
  MdLocalGasStation,
  MdOutlinePlace,
  MdOutlineVisibility,
  MdOutlineVisibilityOff,
  MdPhoneIphone,
  MdQrCodeScanner,
  MdSearch,
  MdTune,
} from 'react-icons/md';

import * as MockData from '../data/mockData';
import type { Category } from '../models';
import { useNav } from '../navigation';
import { STATIONS_TAB, useAppState } from '../state/appState';
import { softShadow, ZenColors } from '../theme';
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

/** Recouvrement de la carte de solde sur l'en-tête sombre. */
const OVERLAP = 56;

export function HomeScreen() {
  const state = useAppState();
  const nav = useNav();
  const ui = useUi();
  const inset = useShellInset();
  const nearby = MockData.places.slice(0, 6);
  return (
    <Scaffold bar={<div />} barHeight={0} back={false}>
      <HomeHero />
      <div style={{ padding: `0 16px ${inset + 20}px`, marginTop: -OVERLAP, position: 'relative' }}>
        {state.primaryCard ? <WalletCard /> : <NoCardPanel />}
        <div style={{ height: 26 }} />
        <SectionHead title="Nos produits" action="Tout voir" onAction={() => nav.push(<AllCategoriesScreen />)} />
        <CategoryIcons />
        <div style={{ height: 22 }} />
        <SectionHead title="Stations proches" action="Voir la carte" onAction={() => state.setTab(STATIONS_TAB)} />
        <div className="h-scroll">
          {nearby.map((p) => (
            <PlaceCard key={p.id} place={p} onClick={() => showPlaceSheet(ui, p)} />
          ))}
        </div>
        <div style={{ height: 12 }} />
        <SectionHead title="À découvrir" />
        <PromoCarousel />
      </div>
    </Scaffold>
  );
}

/** En-tête photo : salutation, ville, Payer, notifications, accroche et recherche. */
function HomeHero() {
  const state = useAppState();
  const nav = useNav();
  const pay = useStartQrPayment();
  const firstName = state.account?.firstName ?? '';
  return (
    <div
      style={{
        position: 'relative',
        padding: `16px 18px ${OVERLAP + 26}px`,
        borderRadius: '0 0 32px 32px',
        overflow: 'hidden',
        color: '#fff',
        background: `${ZenColors.night} url(assets/images/hero_oasis.jpg) 42% 0% / auto 165% no-repeat`,
      }}
    >
      <div
        aria-hidden
        style={{
          position: 'absolute',
          top: 0,
          right: 0,
          bottom: 0,
          left: 0,
          background: 'linear-gradient(180deg, rgba(7,28,48,.55) 0%, rgba(7,28,48,.62) 40%, rgba(5,36,64,.96) 100%)',
        }}
      />
      <div style={{ position: 'relative' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Avatar name={`${firstName} ${state.account?.lastName ?? ''}`} size={46} light />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 13.5, fontWeight: 600, opacity: 0.8 }}>Bonjour,</div>
            <div className="clamp-1" style={{ fontSize: 18, fontWeight: 800 }}>
              {firstName}
            </div>
          </div>
          <RoundButton glass label="Payer par QR" onClick={pay}>
            <MdQrCodeScanner size={22} />
          </RoundButton>
          <NotificationsButton glass onClick={() => nav.push(<NotificationsScreen />)} />
        </div>
        <div style={{ height: 30 }} />
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 14, fontWeight: 600, opacity: 0.9 }}>
          <MdOutlinePlace size={18} />
          <span>Lomé, Togo</span>
        </div>
        <div style={{ height: 6 }} />
        <div style={{ fontSize: 30, fontWeight: 800, lineHeight: 1.12, letterSpacing: -0.3 }}>
          Tout ZENER,
          <br />
          dans votre poche
        </div>
        <div style={{ height: 12 }} />
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontSize: 13.5, fontWeight: 600 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, opacity: 0.88 }}>
            <MdLocalGasStation size={17} />
            <span>Carburant + services</span>
          </span>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              padding: '5px 12px',
              borderRadius: 999,
              background: ZenColors.green,
              color: '#fff',
              fontWeight: 800,
            }}
          >
            Oasis 24h/24
          </span>
        </div>
        <div style={{ height: 18 }} />
        <button
          type="button"
          onClick={() => nav.push(<SearchScreen />)}
          style={{
            width: '100%',
            height: 54,
            padding: '0 6px 0 18px',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            borderRadius: 999,
            background: 'rgba(255,255,255,.14)',
            border: '1px solid rgba(255,255,255,.24)',
            WebkitBackdropFilter: 'blur(10px)',
            backdropFilter: 'blur(10px)',
            color: 'rgba(255,255,255,.85)',
            fontSize: 15.5,
            fontWeight: 500,
            textAlign: 'left',
          }}
        >
          <MdSearch size={22} />
          <span style={{ flex: 1 }}>Produit, station, restaurant…</span>
          <span
            style={{
              width: 42,
              height: 42,
              borderRadius: '50%',
              background: '#fff',
              color: ZenColors.ink,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <MdTune size={20} />
          </span>
        </button>
      </div>
    </div>
  );
}

/** Carte de solde : montant masquable, numéro, puis Recharger, Payer, Historique. */
function WalletCard() {
  const state = useAppState();
  const nav = useNav();
  const pay = useStartQrPayment();
  const [hidden, setHidden] = useState(false);
  const card = state.primaryCard!;
  const last = spacedCardNumber(card.number).slice(-4);
  return (
    <div
      style={{
        position: 'relative',
        overflow: 'hidden',
        padding: 18,
        borderRadius: 26,
        color: '#fff',
        background: `linear-gradient(135deg, ${ZenColors.blue} 0%, ${ZenColors.blueDeep} 100%)`,
        boxShadow: '0 16px 34px rgba(10,79,134,.32)',
      }}
    >
      {/* Halo vert ZenFamili. */}
      <div
        aria-hidden
        style={{
          position: 'absolute',
          right: -60,
          top: -70,
          width: 200,
          height: 200,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(139,198,58,.55), rgba(139,198,58,0) 70%)',
        }}
      />
      <div style={{ position: 'relative' }}>
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <span style={{ flex: 1, fontSize: 14, fontWeight: 600, opacity: 0.85 }}>Solde ZenCard</span>
          <span style={{ fontSize: 13, fontWeight: 700, opacity: 0.85, letterSpacing: 1 }}>•••• {last}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 2 }}>
          <span style={{ fontSize: 31, fontWeight: 800, letterSpacing: -0.3 }}>
            {hidden ? '••••••' : money(card.balance)}
            <span style={{ fontSize: 16, fontWeight: 700, opacity: 0.85 }}> XOF</span>
          </span>
          <button
            type="button"
            aria-label={hidden ? 'Afficher le solde' : 'Masquer le solde'}
            onClick={() => setHidden(!hidden)}
            style={{ width: 36, height: 36, borderRadius: '50%', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: 0.85 }}
          >
            {hidden ? <MdOutlineVisibility size={20} /> : <MdOutlineVisibilityOff size={20} />}
          </button>
        </div>
        <div className="clamp-1" style={{ fontSize: 13.5, fontWeight: 500, opacity: 0.8 }}>
          {card.fuelType}
        </div>
        <div style={{ height: 16 }} />
        <div style={{ display: 'flex', gap: 10 }}>
          <WalletAction label="Recharger" icon={MdAdd} onClick={() => nav.push(<RechargeScreen card={card} />)} />
          <WalletAction label="Payer" icon={MdQrCodeScanner} accent onClick={pay} />
          <WalletAction label="Historique" icon={MdHistory} onClick={() => nav.push(<TransactionsScreen card={card} />)} />
        </div>
      </div>
    </div>
  );
}

function WalletAction(props: { label: string; icon: ComponentType<{ size?: number }>; onClick: () => void; accent?: boolean }) {
  const Icon = props.icon;
  return (
    <button
      type="button"
      className="tappable"
      onClick={props.onClick}
      style={{
        flex: 1,
        minWidth: 0,
        height: 50,
        borderRadius: 999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        background: props.accent ? ZenColors.green : 'rgba(255,255,255,.16)',
        border: props.accent ? 'none' : '1px solid rgba(255,255,255,.22)',
        color: '#fff',
        fontSize: 14.5,
        fontWeight: 700,
        boxShadow: props.accent ? '0 8px 18px rgba(94,154,28,.4)' : undefined,
      }}
    >
      <Icon size={20} />
      <span>{props.label}</span>
    </button>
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

/** Catégories en icônes, quatre par ligne. */
function CategoryIcons() {
  const nav = useNav();
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', columnGap: 10, rowGap: 14 }}>
      {MockData.categories.map((c) => (
        <button
          key={c.title}
          type="button"
          className="tappable"
          onClick={() => openCategory(nav, c)}
          style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', minWidth: 0 }}
        >
          <span
            style={{
              width: '100%',
              height: 70,
              borderRadius: 20,
              background: '#fff',
              border: `1px solid ${ZenColors.line}`,
              boxShadow: softShadow,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <CategoryIcon category={c} size={44} />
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
