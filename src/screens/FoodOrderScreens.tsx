import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  MdAdd,
  MdAddLocationAlt,
  MdCall,
  MdChat,
  MdDeleteOutline,
  MdOutlineInfo,
  MdPhotoCamera,
  MdRemove,
  MdSend,
  MdShoppingBasket,
  MdStorefront,
  MdTwoWheeler,
} from 'react-icons/md';

import { errorMessage } from '../api/client';
import {
  brandNames,
  cartCount,
  cartTotal,
  placeTitle,
  type Address,
  type Brand,
  type FoodOrder,
  type FoodOrderStatus,
  type Place,
  type ZenCard,
} from '../models';
import { useNav } from '../navigation';
import { appState, foodStatusLabel, useAppState } from '../state/appState';
import { ZenColors } from '../theme';
import { useUi } from '../ui';
import { dateTimeLabel, money, spacedCardNumber } from '../utils/format';
import { distanceKm, kmLabel } from '../utils/geo';
import { openLink } from '../utils/links';
import { BottomAction, confirmDialog, EmptyMessage, IconButton, PillButton, ZenField } from '../widgets/common';
import { InfoRow, Panel, ProductImage, Radio, StatusPill, StepTimeline, type Tone } from '../widgets/kit';
import { Scaffold } from '../widgets/scaffold';
import { ZenCardThumbnail } from '../widgets/ZenCardView';
import { AddressFormScreen } from './AddressesScreen';
import { openCategory } from './CatalogScreens';
import { askPin, cardRefusedMessage, pickCard, usePaymentGuard } from './PaymentSheets';
import { OpenPill, PlaceActions, PlaceRow } from './PlaceViews';
import { RechargeScreen } from './RechargeScreen';

const shopWord = (brand: Brand) => (brand === 'bonici' ? 'restaurant' : 'boutique');

/** Bouton flottant des listes et fiches Bonici et Daba. */
export function CartFab({ brand }: { brand: Brand }) {
  const { cart } = useAppState();
  const nav = useNav();
  if (!cart || cart.brand !== brand) return null;
  return (
    <button type="button" className="cart-fab" onClick={() => nav.push(<CartScreen />)}>
      <MdShoppingBasket size={24} />
      <span className="count">{cartCount(cart)}</span>
      <span>{money(cartTotal(cart))} F</span>
    </button>
  );
}

/** « Un panier par enseigne » : propose de vider le panier d'une autre enseigne. */
export async function confirmBrand(ui: ReturnType<typeof useUi>, brand: Brand, current: Brand | undefined): Promise<boolean> {
  if (!current || current === brand) return true;
  return confirmDialog(ui, {
    title: 'Vider le panier ?',
    message: `Votre panier contient des articles ${brandNames[current]}. Pour commander chez ${brandNames[brand]}, il faut d'abord le vider.`,
    action: 'Vider le panier',
    destructive: true,
  });
}

function QuantityStepper(props: { value: number; onChange: (v: number) => void }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, background: ZenColors.tint, borderRadius: 12 }}>
      <IconButton label="Diminuer" color={ZenColors.blue} onClick={() => props.onChange(props.value - 1)} style={{ width: 36, height: 36 }}>
        <MdRemove size={20} />
      </IconButton>
      <span style={{ minWidth: 22, textAlign: 'center', fontSize: 16, fontWeight: 700 }}>{props.value}</span>
      <IconButton label="Augmenter" color={ZenColors.blue} onClick={() => props.onChange(props.value + 1)} style={{ width: 36, height: 36 }}>
        <MdAdd size={20} />
      </IconButton>
    </span>
  );
}

export function CartScreen() {
  const state = useAppState();
  const nav = useNav();
  const cart = state.cart;

  if (!cart) {
    return (
      <Scaffold title="Panier">
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 24, textAlign: 'center' }}>
          <MdShoppingBasket size={80} color="#DDDDDD" />
          <div style={{ height: 12 }} />
          <div style={{ fontSize: 19, fontWeight: 700, color: '#777' }}>Votre panier est vide</div>
          <div style={{ height: 18 }} />
          <PillButton
            label="Voir les restaurants"
            onClick={() => {
              const bonici = appState.categories.find((c) => c.brand === 'bonici');
              nav.pop();
              if (bonici) window.setTimeout(() => openCategory(nav, bonici), 300);
            }}
          />
        </div>
      </Scaffold>
    );
  }

  return (
    <Scaffold title={`Panier ${brandNames[cart.brand]}`} background={ZenColors.page} bottom={<BottomAction label="Continuer" onClick={() => nav.push(<DeliveryScreen />)} />}>
      <div style={{ padding: '6px 14px 18px', display: 'flex', flexDirection: 'column', gap: 10 }}>
        {cart.items.map((item) => (
          <div key={item.id} style={{ background: '#fff', borderRadius: 16, padding: 12, display: 'flex', alignItems: 'center', gap: 12, boxShadow: '0 1px 3px rgba(0,0,0,.15)' }}>
            <ProductImage src={item.product.images[0]} size={58} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 16, fontWeight: 700 }}>{item.product.name}</div>
              {item.detail && <div style={{ fontSize: 13.5, color: ZenColors.inkSoft }}>{item.detail}</div>}
              <div style={{ fontSize: 14.5, fontWeight: 700, color: ZenColors.blue }}>{money(item.unitPrice)} F</div>
              <div style={{ height: 6 }} />
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <QuantityStepper value={item.quantity} onChange={(q) => state.setCartQuantity(item, q)} />
                <IconButton label="Supprimer" color={ZenColors.danger} onClick={() => state.setCartQuantity(item, 0)}>
                  <MdDeleteOutline size={24} />
                </IconButton>
              </div>
            </div>
          </div>
        ))}
        <Panel>
          <InfoRow label="Sous-total" value={`${money(cartTotal(cart))} F`} strong />
        </Panel>
        <ZenField
          hint={`Note pour le ${shopWord(cart.brand)} (sans piment, sonner au portail…)`}
          value={cart.note}
          onChange={(v) => state.setCartNote(v)}
          maxLines={3}
        />
      </div>
    </Scaffold>
  );
}

/** Restaurants et boutiques qui prennent les commandes dans l'application, du plus proche au plus loin. */
const shopsOf = (brand: Brand) => appState.placesOf(brand).filter((p) => p.takesOrders);

function nearestShop(brand: Brand): Place | undefined {
  return shopsOf(brand)[0];
}

function DeliveryScreen() {
  const state = useAppState();
  const nav = useNav();
  const ui = useUi();
  const brand = state.cart?.brand ?? 'bonici';
  const [mode, setMode] = useState<FoodOrder['mode']>('delivery');
  const [shop, setShop] = useState<Place | undefined>(() => nearestShop(brand));
  const [address, setAddress] = useState<Address | undefined>(state.defaultAddress);
  // Adresse non enregistrée, utilisée pour cette seule commande.
  const [oneOff, setOneOff] = useState<Address | undefined>();
  const choices = oneOff ? [...state.addresses, oneOff] : state.addresses;

  const changeShop = () => nav.push(<ShopPickerScreen brand={brand} selected={shop} onPick={(p) => setShop(p)} />);
  const newAddress = () =>
    nav.push(
      <AddressFormScreen
        offerSave
        onDone={(a, saved) => {
          if (!saved) setOneOff(a);
          setAddress(a);
        }}
      />,
    );

  const next = () => {
    if (!shop) {
      ui.showMessage(`Aucun ${shopWord(brand)} disponible.`);
      return;
    }
    if (mode === 'delivery' && !shop.delivers) {
      ui.showMessage(`Ce ${shopWord(brand)} ne livre pas : choisissez le retrait sur place.`);
      return;
    }
    if (mode === 'delivery' && !address) {
      ui.showMessage('Choisissez une adresse de livraison.');
      return;
    }
    nav.push(<FoodRecapScreen shop={shop} mode={mode} address={mode === 'delivery' ? address : undefined} />);
  };

  return (
    <Scaffold title="Livraison ou retrait" background={ZenColors.page} bottom={<BottomAction label="Continuer" onClick={next} />}>
      <div style={{ padding: '6px 14px 18px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', gap: 10 }}>
          {(
            [
              ['delivery', 'Me faire livrer', MdTwoWheeler],
              ['pickup', 'Retirer sur place', MdStorefront],
            ] as const
          ).map(([value, label, Icon]) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={mode === value}
              onClick={() => setMode(value)}
              style={{
                flex: 1,
                padding: '16px 10px',
                borderRadius: 16,
                background: mode === value ? ZenColors.blue : '#fff',
                color: mode === value ? '#fff' : ZenColors.ink,
                border: `1.5px solid ${mode === value ? ZenColors.blue : '#DCE4EC'}`,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 6,
                fontSize: 15.5,
                fontWeight: 700,
              }}
            >
              <Icon size={28} />
              {label}
            </button>
          ))}
        </div>

        <Panel title={brand === 'bonici' ? 'Restaurant' : 'Boutique'}>
          {shop ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 16, fontWeight: 700 }}>{placeTitle(shop)}</div>
                <div style={{ fontSize: 14, color: ZenColors.inkSoft }}>
                  {shop.address} · {kmLabel(shop.distanceKm)}
                </div>
                <div style={{ height: 4 }} />
                <OpenPill place={shop} />
              </div>
              <PillButton label="Changer" color={ZenColors.grey} onClick={changeShop} />
            </div>
          ) : (
            <div>Aucun {shopWord(brand)} disponible.</div>
          )}
        </Panel>

        {mode === 'delivery' && (
          <Panel title="Adresse de livraison">
            {choices.length === 0 && <div style={{ fontSize: 15, color: ZenColors.inkSoft, paddingBottom: 6 }}>Aucune adresse enregistrée.</div>}
            {choices.map((a) => (
              <button
                key={a.id}
                type="button"
                role="radio"
                aria-checked={address?.id === a.id}
                onClick={() => setAddress(a)}
                style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 12, padding: '8px 0', textAlign: 'left' }}
              >
                <Radio checked={address?.id === a.id} />
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ display: 'block', fontSize: 15.5, fontWeight: 700 }}>
                    {a.name}
                    {a.id < 0 ? ' (cette commande)' : ''}
                  </span>
                  <span style={{ display: 'block', fontSize: 14, color: ZenColors.inkSoft }}>
                    {a.district} · {a.landmark}
                  </span>
                  {shop && <span style={{ display: 'block', fontSize: 13, color: '#6E6E6E' }}>À {kmLabel(distanceKm(shop, a))} du {shopWord(brand)}</span>}
                </span>
              </button>
            ))}
            <button type="button" className="link-button" style={{ display: 'flex', alignItems: 'center', gap: 6 }} onClick={newAddress}>
              <MdAddLocationAlt size={22} />
              Nouvelle adresse
            </button>
          </Panel>
        )}
      </div>
    </Scaffold>
  );
}

/** Liste triée par distance (les mêmes lignes que l'onglet Stations). */
function ShopPickerScreen(props: { brand: Brand; selected?: Place; onPick: (p: Place) => void }) {
  const nav = useNav();
  const shops = shopsOf(props.brand);
  return (
    <Scaffold title={props.brand === 'bonici' ? 'Restaurants Bonici' : 'Boutiques Daba'}>
      {shops.length === 0 ? (
        <EmptyMessage>Aucun établissement disponible.</EmptyMessage>
      ) : (
        <div style={{ padding: '6px 0 16px' }}>
          {shops.map((p) => (
            <PlaceRow
              key={p.id}
              place={p}
              selected={props.selected?.id === p.id}
              trailing={
                <span style={{ marginLeft: 8 }}>
                  <OpenPill place={p} />
                </span>
              }
              onClick={() => {
                props.onPick(p);
                nav.pop();
              }}
            />
          ))}
        </div>
      )}
    </Scaffold>
  );
}

function FoodRecapScreen(props: { shop: Place; mode: FoodOrder['mode']; address?: Address }) {
  const state = useAppState();
  const nav = useNav();
  const ui = useUi();
  const guard = usePaymentGuard();
  const [chosen, setChosen] = useState<ZenCard | null>(null);
  const cart = state.cart;
  const { shop, mode, address } = props;
  // Frais de livraison et délai estimés par le serveur (distance, paramètres de livraison).
  const [quote, setQuote] = useState<Awaited<ReturnType<typeof state.quoteFoodOrder>> | null>(null);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  useEffect(() => {
    state.quoteFoodOrder(shop, mode, address).then(setQuote, (e) => setQuoteError(errorMessage(e)));
  }, []);
  const km = quote?.distanceKm ?? (mode === 'delivery' && address ? distanceKm(shop, address) : shop.distanceKm);
  const fee = quote?.fee ?? 0;
  const etaMinutes = quote?.etaMinutes;
  const subtotal = quote?.subtotal ?? cartTotal(cart);
  const total = quote?.total ?? subtotal;
  const card = chosen ?? state.primaryCard;
  const [busy, setBusy] = useState(false);

  const order = async () => {
    if (!guard() || !card || !cart || busy) return;
    if (!quote) {
      ui.showMessage(quoteError ?? 'Estimation en cours…');
      return;
    }
    if (total > card.balance) {
      const recharge = await confirmDialog(ui, {
        title: 'Solde insuffisant',
        message: `Il manque ${money(total - card.balance)} XOF sur votre ZenCard.`,
        action: 'Recharger',
      });
      if (recharge) nav.push(<RechargeScreen card={card} />);
      return;
    }
    const pin = await askPin(ui, card, { amount: total, label: placeTitle(shop) });
    if (!pin) return;
    setBusy(true);
    try {
      const placed = await state.placeFoodOrder({ card, shop, mode, address, pin });
      nav.popToRootAndPush(<FoodOrderTrackingScreen orderRef={placed.ref} />);
    } catch (e) {
      cardRefusedMessage(ui, e);
    } finally {
      setBusy(false);
    }
  };

  if (!cart) return <Scaffold title="Récapitulatif" />;

  return (
    <Scaffold title="Récapitulatif" background={ZenColors.page} bottom={<BottomAction label={`Commander · ${money(total)} F`} onClick={order} />}>
      <div style={{ padding: '6px 14px 18px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <Panel title="Articles">
          {cart.items.map((i) => (
            <InfoRow key={i.id} label={`${i.quantity} × ${i.product.name}`} value={`${money(i.unitPrice * i.quantity)} F`} />
          ))}
          {cart.note && <div style={{ fontSize: 14, color: ZenColors.inkSoft, paddingTop: 4 }}>Note : {cart.note}</div>}
        </Panel>
        <Panel title={mode === 'delivery' ? 'Livraison' : 'Retrait sur place'}>
          <InfoRow label={brand(cart.brand)} value={placeTitle(shop)} />
          {mode === 'delivery' && address && <InfoRow label="Adresse" value={`${address.name}, ${address.district}`} />}
          {mode === 'pickup' && <InfoRow label="Adresse" value={shop.address} />}
          <InfoRow label="Distance" value={kmLabel(km)} />
          <InfoRow label="Délai estimé" value={etaMinutes == null ? (quoteError ? '—' : '…') : `${etaMinutes} min`} />
          {quoteError && <div style={{ fontSize: 14, color: ZenColors.danger, paddingTop: 4 }}>{quoteError}</div>}
          {mode === 'delivery' && <InfoRow label="Frais de livraison" value={`${money(fee)} F`} />}
          {mode === 'delivery' && (
            <div style={{ display: 'flex', gap: 6, fontSize: 13, color: '#6E6E6E', paddingTop: 4 }}>
              <MdOutlineInfo size={17} style={{ flexShrink: 0 }} />
              Estimation, confirmée par le {shopWord(cart.brand)}.
            </div>
          )}
        </Panel>
        <Panel title="Paiement">
          <InfoRow label="Sous-total" value={`${money(subtotal)} F`} />
          {fee > 0 && <InfoRow label="Livraison (estimation)" value={`${money(fee)} F`} />}
          <InfoRow label="Total" value={`${money(total)} F`} strong color={ZenColors.blue} />
          <div style={{ height: 10 }} />
          {card ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <ZenCardThumbnail width={64} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 14.5, fontWeight: 700, color: ZenColors.blue }}>{spacedCardNumber(card.number)}</div>
                <div style={{ fontSize: 13.5, color: ZenColors.inkSoft }}>Solde : {money(card.balance)} XOF</div>
              </div>
              {state.cards.length > 1 && (
                <PillButton
                  label="Modifier"
                  onClick={async () => {
                    const picked = await pickCard(ui, state.cards);
                    if (picked) setChosen(picked);
                  }}
                />
              )}
            </div>
          ) : (
            <div style={{ fontSize: 15, color: ZenColors.danger, fontWeight: 600 }}>Aucune ZenCard liée au compte.</div>
          )}
        </Panel>
      </div>
    </Scaffold>
  );
}

const brand = (b: Brand) => (b === 'bonici' ? 'Restaurant' : 'Boutique');

// ---------- Suivi ----------

export function foodOrderTone(order: FoodOrder): Tone {
  switch (order.status) {
    case 'sent':
      return 'blue';
    case 'accepted':
    case 'preparing':
      return 'orange';
    case 'delivering':
    case 'ready':
      return 'green';
    case 'delivered':
      return 'grey';
    case 'cancelled':
    case 'refused':
      return 'red';
  }
}

function foodSteps(order: FoodOrder): { status: FoodOrderStatus; label: string }[] {
  return [
    { status: 'sent', label: 'Envoyée' },
    { status: 'accepted', label: 'Acceptée' },
    { status: 'preparing', label: 'En préparation' },
    order.mode === 'delivery' ? { status: 'delivering', label: 'En livraison' } : { status: 'ready', label: 'Prête au retrait' },
    { status: 'delivered', label: order.mode === 'delivery' ? 'Livrée' : 'Retirée' },
  ];
}

export function FoodOrderTrackingScreen({ orderRef }: { orderRef: string }) {
  const state = useAppState();
  const nav = useNav();
  const ui = useUi();
  const order = state.findFoodOrder(orderRef);
  if (!order) return <Scaffold title="Suivi de la commande" />;
  const steps = foodSteps(order);
  const failed = order.status === 'refused' || order.status === 'cancelled';
  const reached = failed ? 1 : steps.findIndex((s) => s.status === order.status) + 1;
  const eta = new Date(order.date.getTime() + order.etaMinutes * 60_000);
  const finished = failed || order.status === 'delivered';

  const cancel = async () => {
    const ok = await confirmDialog(ui, {
      title: 'Annuler la commande',
      message: `${money(order.total)} XOF seront remboursés sur votre ZenCard.`,
      action: 'Annuler la commande',
      destructive: true,
    });
    if (!ok) return;
    try {
      await state.cancelFoodOrder(order);
      ui.showMessage('Commande annulée et remboursée.');
    } catch (e) {
      ui.showMessage(errorMessage(e));
    }
  };

  const contact = (whatsApp: boolean) => {
    const phone = (order.courierPhone ?? order.shop.phone).replace(/\D/g, '');
    openLink(ui, phone ? (whatsApp ? `https://wa.me/${phone}` : `tel:${phone}`) : '', 'Numéro de la personne en charge non renseigné.');
  };

  return (
    <Scaffold
      title="Suivi de la commande"
      background={ZenColors.page}
      bottom={
        order.status === 'sent' ? (
          <div className="bottom-action">
            <button type="button" className="secondary-button" style={{ borderColor: ZenColors.danger, color: ZenColors.danger }} onClick={cancel}>
              Annuler la commande
            </button>
          </div>
        ) : undefined
      }
    >
      <div style={{ padding: '6px 14px 18px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <Panel>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 18, fontWeight: 700 }}>{placeTitle(order.shop)}</div>
              <div style={{ fontSize: 13.5, color: '#6E6E6E' }}>
                Réf. {order.ref} · {dateTimeLabel(order.date)}
              </div>
            </div>
            <StatusPill label={foodStatusLabel(order)} tone={foodOrderTone(order)} />
          </div>
          {!finished && (
            <div style={{ marginTop: 10, padding: 12, borderRadius: 12, background: ZenColors.tint, fontSize: 15.5, fontWeight: 700, color: ZenColors.blue }}>
              {order.mode === 'delivery' ? 'Livraison estimée' : 'Prête vers'} {String(eta.getHours()).padStart(2, '0')}h{String(eta.getMinutes()).padStart(2, '0')}
            </div>
          )}
        </Panel>

        {failed ? (
          <Panel>
            <div style={{ fontSize: 16, fontWeight: 700, color: ZenColors.danger }}>
              {order.status === 'refused' ? `Commande refusée par le ${shopWord(order.brand)}` : 'Commande annulée'}
            </div>
            {order.refusalReason && <div style={{ fontSize: 15, marginTop: 4 }}>Motif : {order.refusalReason}</div>}
            <div style={{ fontSize: 15, marginTop: 4 }}>{money(order.total)} XOF remboursés sur votre ZenCard.</div>
          </Panel>
        ) : (
          <Panel>
            <StepTimeline steps={steps.map((s) => ({ label: s.label, date: order.history[s.status] }))} reached={reached} />
          </Panel>
        )}

        {!failed && (
          <Panel title="Personne en charge">
            <div style={{ fontSize: 16, fontWeight: 700 }}>{order.courier ?? `En attente d'acceptation par le ${shopWord(order.brand)}`}</div>
            <div style={{ height: 12 }} />
            <div style={{ display: 'flex', gap: 8 }}>
              <ContactButton icon={<MdCall size={20} />} label="Appeler" onClick={() => contact(false)} />
              <ContactButton icon={<MdChat size={20} />} label="WhatsApp" onClick={() => contact(true)} />
              <ContactButton icon={<MdSend size={20} />} label="Message" onClick={() => nav.push(<ConversationScreen orderRef={order.ref} />)} />
            </div>
          </Panel>
        )}

        <Panel title="Détail de la commande">
          {order.items.map((i) => (
            <InfoRow key={i.id} label={`${i.quantity} × ${i.product.name}`} value={`${money(i.unitPrice * i.quantity)} F`} />
          ))}
          {order.fee > 0 && <InfoRow label="Livraison" value={`${money(order.fee)} F`} />}
          <InfoRow label="Total payé" value={`${money(order.total)} F`} strong />
          <InfoRow label="Carte" value={spacedCardNumber(order.cardNumber).slice(-9)} />
          {order.note && <div style={{ fontSize: 14, color: ZenColors.inkSoft, paddingTop: 4 }}>Note : {order.note}</div>}
        </Panel>

        <Panel title={order.mode === 'delivery' ? 'Livraison' : 'Retrait'}>
          {order.mode === 'delivery' && order.address ? (
            <>
              <div style={{ fontSize: 15.5, fontWeight: 700 }}>{order.address.name}</div>
              <div style={{ fontSize: 14.5, color: ZenColors.inkSoft }}>
                {order.address.district} · {order.address.landmark}
              </div>
            </>
          ) : (
            <PlaceActions place={order.shop} />
          )}
        </Panel>
      </div>
    </Scaffold>
  );
}

function ContactButton(props: { icon: ReactNode; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={props.onClick}
      style={{ flex: 1, padding: '10px 4px', borderRadius: 14, background: ZenColors.tint, color: ZenColors.blue, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, fontSize: 13.5, fontWeight: 700 }}
    >
      {props.icon}
      {props.label}
    </button>
  );
}

/** Relecture des messages pendant que la conversation est ouverte. */
const CHAT_POLL_MS = 5_000;

export function ConversationScreen({ orderRef }: { orderRef: string }) {
  const state = useAppState();
  const ui = useUi();
  const order = state.findFoodOrder(orderRef);
  const [text, setText] = useState('');
  const photoInput = useRef<HTMLInputElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const count = order?.messages.length ?? 0;
  useEffect(() => {
    end.current?.scrollIntoView({ behavior: 'smooth' });
  }, [count]);
  const orderId = order?.id;
  useEffect(() => {
    const current = state.foodOrders.find((o) => o.id === orderId);
    if (!current) return;
    state.loadMessages(current).catch(() => undefined);
    const timer = window.setInterval(() => {
      const o = state.foodOrders.find((f) => f.id === orderId);
      if (o) state.loadMessages(o).catch(() => undefined);
    }, CHAT_POLL_MS);
    return () => window.clearInterval(timer);
  }, [orderId]);
  if (!order) return <Scaffold title="Conversation" />;

  const send = async () => {
    if (text.trim() === '') return;
    const message = text.trim();
    setText('');
    try {
      await state.sendMessage(order, { text: message });
    } catch (e) {
      setText(message);
      ui.showMessage(errorMessage(e));
    }
  };

  return (
    <Scaffold
      title={
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <span>{placeTitle(order.shop)}</span>
          <span style={{ fontSize: 12, fontWeight: 600 }}>Commande {order.ref}</span>
        </div>
      }
      bottom={
        <form
          className="bottom-action"
          style={{ display: 'flex', alignItems: 'center', gap: 8, borderTop: `1px solid ${ZenColors.divider}` }}
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
        >
          <input
            ref={photoInput}
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) state.sendMessage(order, { photo: URL.createObjectURL(file) }).catch((err) => ui.showMessage(errorMessage(err)));
              e.target.value = '';
            }}
          />
          <IconButton label="Envoyer une photo" color={ZenColors.blue} onClick={() => photoInput.current?.click()}>
            <MdPhotoCamera size={26} />
          </IconButton>
          <input
            className="zen-field-input"
            style={{ background: ZenColors.tint, borderRadius: 22, padding: '12px 16px', color: ZenColors.ink, fontWeight: 500 }}
            placeholder="Votre message"
            aria-label="Votre message"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <IconButton label="Envoyer" color={ZenColors.blue} onClick={send}>
            <MdSend size={26} />
          </IconButton>
        </form>
      }
    >
      {order.messages.length === 0 ? (
        <EmptyMessage>
          Aucun message pour l'instant.
          <br />
          Écrivez à la personne en charge de votre commande.
        </EmptyMessage>
      ) : (
        <div style={{ padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 8 }}>
          {order.messages.map((m) => (
            <div key={m.id} className={`chat-bubble ${m.fromMe ? 'me' : 'them'}`}>
              {m.photo && <img src={m.photo} alt="Photo envoyée" />}
              {m.text}
              <div style={{ fontSize: 11, opacity: 0.7, marginTop: 4, textAlign: 'right' }}>
                {String(m.date.getHours()).padStart(2, '0')}:{String(m.date.getMinutes()).padStart(2, '0')}
              </div>
            </div>
          ))}
          <div ref={end} />
        </div>
      )}
    </Scaffold>
  );
}

