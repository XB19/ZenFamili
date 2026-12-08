import { useState, type ComponentType } from 'react';
import {
  MdAdd,
  MdArrowRightAlt,
  MdCardGiftcard,
  MdChevronRight,
  MdEditNote,
  MdFavorite,
  MdFavoriteBorder,
  MdOutlinePin,
  MdPersonOutline,
  MdPhoneIphone,
  MdRemove,
} from 'react-icons/md';

import { type Brand, type Category, type Product, type ProductVariant, type Subcategory, type ZenCard, variantProduct } from '../models';
import { useNav } from '../navigation';
import { ORDERS_TAB, useAppState } from '../state/appState';
import { ZenColors } from '../theme';
import { useUi } from '../ui';
import { money } from '../utils/format';
import {
  BottomAction,
  Checkbox,
  Divider,
  EmptyMessage,
  IconButton,
  OutlinedPanel,
  PillButton,
  ScaleDown,
  showSuccessSheet,
  ZenField,
} from '../widgets/common';
import { ProductImage } from '../widgets/kit';
import { Scaffold, SearchScaffold } from '../widgets/scaffold';
import { ZenCardThumbnail } from '../widgets/ZenCardView';
import { OrderCardScreen } from './CardOrderScreens';
import { CartFab, confirmBrand } from './FoodOrderScreens';
import { CategoryGrid } from './HomeScreen';
import { askPin, cardRefusedMessage, pickCard, usePaymentGuard } from './PaymentSheets';

const priceLabel = (p: Product) => {
  const prices = p.variants?.map((v) => v.price) ?? [];
  const from = prices.length > 0 && Math.max(...prices) > Math.min(...prices) ? 'Dès ' : '';
  return `${from}${money(p.price)} XOF${p.unit == null ? '' : ` / ${p.unit}`}`;
};

export function AllCategoriesScreen() {
  return (
    <Scaffold title="Nos produits">
      <div style={{ padding: '8px 16px 24px' }}>
        <CategoryGrid />
      </div>
    </Scaffold>
  );
}

/** Catégorie de « Nos produits » : parcours de carte, sous-catégories ou produits. */
export function openCategory(nav: ReturnType<typeof useNav>, category: Category) {
  if (category.cardOrder) nav.push(<OrderCardScreen />);
  else if (category.subcategories?.length) nav.push(<SubcategoriesScreen category={category} />);
  else nav.push(<CategoryScreen title={category.title} products={category.products} brand={category.brand} />);
}

export function SubcategoriesScreen({ category }: { category: Category }) {
  const nav = useNav();
  const subs = category.subcategories ?? [];
  const open = (sub: Subcategory) =>
    nav.push(
      <CategoryScreen title={sub.title} subtitle={category.title} products={sub.products} brand={category.brand} emptyText="Aucun produit trouvé." />,
    );
  return (
    <Scaffold title={category.title} fab={category.brand && <CartFab brand={category.brand} />}>
      <div style={{ padding: '8px 16px 100px', display: 'flex', flexDirection: 'column', gap: 10 }}>
        {subs.map((sub) => (
          <button
            key={sub.title}
            type="button"
            className="tappable card"
            onClick={() => open(sub)}
            style={{ width: '100%', padding: 12, display: 'flex', alignItems: 'center', gap: 14, textAlign: 'left' }}
          >
            <span style={{ width: 58, height: 58, flexShrink: 0, borderRadius: 16, background: ZenColors.page, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <img src={sub.icon ?? category.icon} alt="" width={40} height={40} style={{ objectFit: 'scale-down' }} />
            </span>
            <span style={{ flex: 1, minWidth: 0 }}>
              <span style={{ display: 'block', fontSize: 17, fontWeight: 800, color: ZenColors.ink }}>{sub.title}</span>
              <span style={{ display: 'block', fontSize: 14, fontWeight: 500, color: ZenColors.muted }}>{sub.subtitle}</span>
            </span>
            <MdChevronRight size={24} color={ZenColors.muted} />
          </button>
        ))}
      </div>
    </Scaffold>
  );
}

export function CategoryScreen(props: { title: string; subtitle?: string; products: Product[]; brand?: Brand; emptyText?: string }) {
  return (
    <SearchScaffold title={props.title} subtitle={props.subtitle} fab={props.brand && <CartFab brand={props.brand} />}>
      {(query) => {
        const products = props.products.filter((p) => p.name.toLowerCase().includes(query));
        if (products.length === 0) {
          return <EmptyMessage>{query || props.emptyText ? 'Aucun produit trouvé.' : 'Aucun produit disponible pour le moment.'}</EmptyMessage>;
        }
        return (
          <div style={{ padding: `8px 16px ${props.brand ? 100 : 24}px`, display: 'flex', flexDirection: 'column', gap: 12 }}>
            {products.map((p) => (
              <ProductTile key={p.id} product={p} brand={props.brand} />
            ))}
          </div>
        );
      }}
    </SearchScaffold>
  );
}

function ProductTile({ product, brand }: { product: Product; brand?: Brand }) {
  const nav = useNav();
  return (
    <button
      type="button"
      onClick={() => nav.push(<ProductScreen product={product} brand={brand} />)}
      className="tappable card"
      style={{ width: '100%', padding: 12, display: 'flex', alignItems: 'center', textAlign: 'left' }}
    >
      <span style={{ width: 88, height: 88, flexShrink: 0, borderRadius: 16, background: ZenColors.page, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <ProductImage src={product.images[0]} size={72} height={66} />
      </span>
      <span style={{ width: 14 }} />
      <span style={{ flex: 1, minWidth: 0 }}>
        <span className="clamp-1" style={{ display: 'block', fontSize: 17, fontWeight: 800, color: ZenColors.ink }}>
          {product.name}
        </span>
        <span className="clamp-2" style={{ display: 'block', fontSize: 13.5, fontWeight: 500, color: ZenColors.muted, marginTop: 2 }}>
          {product.subtitle}
        </span>
        <span style={{ display: 'flex', alignItems: 'center', marginTop: 8 }}>
          <span style={{ flex: 1, fontSize: 16, fontWeight: 800, color: ZenColors.blue }}>{product.freeAmount ? 'Montant libre' : priceLabel(product)}</span>
          <span style={{ width: 32, height: 32, borderRadius: '50%', background: ZenColors.blue, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <MdArrowRightAlt size={20} />
          </span>
        </span>
      </span>
    </button>
  );
}

export function ProductScreen({ product: base, brand }: { product: Product; brand?: Brand }) {
  const [variant, setVariant] = useState<ProductVariant | undefined>(base.variants?.[0]);
  const product = variant ? variantProduct(base, variant) : base;
  const state = useAppState();
  const nav = useNav();
  const ui = useUi();
  const guard = usePaymentGuard();
  const [image, setImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [favorite, setFavorite] = useState(false);
  const [amount, setAmount] = useState('');
  const [detail, setDetail] = useState('');
  const { unit, images } = product;
  const free = product.freeAmount === true;
  const unitPrice = free ? parseInt(amount, 10) || 0 : product.price;
  const count = free ? 1 : quantity;
  const ready = unitPrice > 0;

  const buy = () => {
    if (!guard()) return;
    nav.push(<CheckoutScreen product={product} quantity={count} unitPrice={unitPrice} detail={free ? detail.trim() : undefined} />);
  };

  const addToCart = async () => {
    if (!brand) return;
    if (!(await confirmBrand(ui, brand, state.cart?.brand))) return;
    state.addToCart(brand, product, count, unitPrice, free && detail.trim() ? detail.trim() : undefined);
    ui.showMessage(`${product.name} ajouté au panier.`);
    if (free) {
      setAmount('');
      setDetail('');
    } else setQuantity(1);
  };
  return (
    <Scaffold
      title={<span style={{ fontWeight: 600 }}>Retour</span>}
      actions={
        <>
          <IconButton label="Favori" color={favorite ? ZenColors.danger : undefined} onClick={() => setFavorite(!favorite)}>
            {favorite ? <MdFavorite size={28} /> : <MdFavoriteBorder size={28} />}
          </IconButton>
          <div style={{ width: 8 }} />
        </>
      }
      bottom={<BottomAction label={brand ? 'Ajouter au panier' : 'Acheter'} onClick={ready ? (brand ? addToCart : buy) : undefined} />}
      fab={brand && <CartFab brand={brand} />}
    >
      <div style={{ padding: '0 16px 16px' }}>
        <div style={{ height: 14 }} />
        <div style={{ height: 200, display: 'flex' }}>
          <div>
            {images.map((src, i) => (
              <button
                key={i}
                type="button"
                aria-label={`Image ${i + 1}`}
                onClick={() => setImage(i)}
                style={{
                  display: 'block',
                  width: 54,
                  height: 56,
                  marginBottom: 7,
                  padding: 5,
                  borderRadius: 12,
                  border: `1px solid ${i === image ? ZenColors.blue : ZenColors.grey}`,
                }}
              >
                <img src={src} alt="" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
              </button>
            ))}
          </div>
          <div style={{ width: images.length > 0 ? 10 : 0 }} />
          {images.length > 0 ? (
            <img src={images[image]} alt={product.name} style={{ flex: 1, minWidth: 0, height: '100%', objectFit: 'contain' }} />
          ) : (
            <ProductImage size="100%" height={200} />
          )}
        </div>
        <div style={{ display: images.length > 1 ? 'flex' : 'none', justifyContent: 'flex-end' }}>
          <span style={{ padding: '5px 14px', background: '#7D7D7D', borderRadius: 6, color: '#fff', fontSize: 13, fontWeight: 600 }}>
            {image + 1}/{images.length}
          </span>
        </div>
        <div style={{ height: 22 }} />
        <div style={{ fontSize: 23, fontWeight: 600, color: ZenColors.blue }}>{base.name}</div>
        <div style={{ height: 12 }} />
        <div style={{ paddingLeft: 6, fontSize: 31, fontWeight: 700 }}>{free ? `${money(unitPrice)} XOF` : priceLabel(product)}</div>
        <div style={{ height: 18 }} />
        <div style={{ fontSize: 18, fontWeight: 600 }}>Description</div>
        <div style={{ height: 8 }} />
        <div style={{ fontSize: 16, fontWeight: 500 }}>{product.description}</div>
        <div style={{ height: 22 }} />
        {base.variants && (
          <>
            <div style={{ fontSize: 18, fontWeight: 600 }}>Choix</div>
            <div style={{ height: 10 }} />
            <div role="radiogroup" aria-label="Choix" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {base.variants.map((v) => {
                const on = v.id === variant?.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    className="tappable"
                    onClick={() => setVariant(v)}
                    style={{
                      padding: '9px 14px',
                      borderRadius: 999,
                      border: `2px solid ${on ? ZenColors.blue : ZenColors.line}`,
                      background: on ? ZenColors.tint : '#fff',
                      color: on ? ZenColors.blue : ZenColors.ink,
                      fontSize: 15,
                      fontWeight: 700,
                    }}
                  >
                    {v.label}
                    {base.variants!.some((x) => x.price !== v.price) && (
                      <span style={{ fontWeight: 500, color: ZenColors.inkSoft }}> · {money(v.price)} F</span>
                    )}
                  </button>
                );
              })}
            </div>
            <div style={{ height: 22 }} />
          </>
        )}
        {free ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, paddingBottom: brand ? 70 : 0 }}>
            <ZenField
              hint="Montant (XOF)"
              value={amount}
              onChange={setAmount}
              digitsOnly
              maxLength={7}
              icon={<MdOutlinePin size={24} />}
              textStyle={{ fontSize: 18, fontWeight: 700 }}
            />
            <ZenField hint="Précisez votre consommation" value={detail} onChange={setDetail} icon={<MdEditNote size={24} />} maxLines={2} />
          </div>
        ) : (
        <OutlinedPanel padding="22px 20px" style={{ display: 'flex', alignItems: 'center', marginBottom: brand ? 70 : 0 }}>
          <QuantityButton
            icon={MdRemove}
            color={ZenColors.blue}
            label="Diminuer la quantité"
            onClick={quantity > 1 ? () => setQuantity(quantity - 1) : undefined}
          />
          <div style={{ flex: 1, textAlign: 'center' }}>
            <div style={{ fontSize: 25, fontWeight: 600, color: ZenColors.blue }}>
              {unit == null ? quantity : `${quantity} ${unit}(s)`}
            </div>
            <div style={{ fontSize: 18, fontWeight: 600, whiteSpace: 'pre' }}>{money(product.price * quantity)}  F CFA</div>
          </div>
          <QuantityButton icon={MdAdd} color={ZenColors.green} label="Augmenter la quantité" onClick={() => setQuantity(quantity + 1)} />
        </OutlinedPanel>
        )}
      </div>
    </Scaffold>
  );
}

function QuantityButton(props: {
  icon: ComponentType<{ size?: number; color?: string }>;
  color: string;
  label: string;
  onClick?: () => void;
}) {
  const Icon = props.icon;
  return (
    <button
      type="button"
      className="tappable"
      aria-label={props.label}
      aria-disabled={!props.onClick}
      onClick={props.onClick}
      style={{
        width: 54,
        height: 54,
        flexShrink: 0,
        borderRadius: 12,
        background: props.color,
        boxShadow: '0 1px 3px rgba(0,0,0,.3)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: props.onClick ? 'pointer' : 'default',
      }}
    >
      <Icon size={30} color="#fff" />
    </button>
  );
}

export function CheckoutScreen(props: { product: Product; quantity: number; unitPrice?: number; detail?: string }) {
  const { product, quantity, detail } = props;
  const unitPrice = props.unitPrice ?? product.price;
  const state = useAppState();
  const nav = useNav();
  const ui = useUi();
  const [chosen, setChosen] = useState<ZenCard | null>(null);
  const [gift, setGift] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [errors, setErrors] = useState<{ name?: string; phone?: string }>({});
  const guard = usePaymentGuard();
  const card = chosen ?? state.primaryCard;
  const total = unitPrice * quantity;

  const chooseCard = async () => {
    const picked = await pickCard(ui, state.cards);
    if (picked) setChosen(picked);
  };

  const submit = async () => {
    if (!guard() || card == null) return;
    if (gift) {
      const next = {
        name: name.trim() === '' ? 'Renseignez le nom du bénéficiaire' : undefined,
        phone: phone.trim().length < 8 ? 'Numéro de téléphone invalide' : undefined,
      };
      setErrors(next);
      if (next.name || next.phone) return;
    }
    if (total > card.balance) {
      ui.showMessage('Solde insuffisant. Rechargez votre ZenCard.');
      return;
    }
    const pin = await askPin(ui, card, { amount: total, label: product.name });
    if (!pin) return;
    try {
      await state.purchase({ card, product, quantity, unitPrice, detail, beneficiary: gift ? name.trim() : undefined, pin });
    } catch (e) {
      cardRefusedMessage(ui, e);
      return;
    }
    await showSuccessSheet(ui, {
      title: 'Achat validé',
      message: gift ? `Votre cadeau pour ${name.trim()} est enregistré.` : 'Retrouvez votre achat dans vos commandes.',
    });
    state.setTab(ORDERS_TAB);
    nav.popToRoot();
  };

  return (
    <Scaffold
      title={<span style={{ fontWeight: 600 }}>Retour</span>}
      bottom={<BottomAction label="Valider l'achat" onClick={submit} />}
    >
      <div style={{ padding: '12px 10px 16px' }}>
        <OutlinedPanel padding={24}>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <div style={{ width: 54, height: 54, flexShrink: 0, padding: 3, background: ZenColors.tint, borderRadius: 8 }}>
              <ProductImage src={product.images[0]} size="100%" style={{ objectFit: 'scale-down' }} />
            </div>
            <div style={{ width: 14 }} />
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 23, fontWeight: 600 }}>{product.name}</div>
              <div style={{ fontSize: 16, fontWeight: 600, color: ZenColors.blue }}>Quantité: {quantity}</div>
            </div>
          </div>
          <div style={{ padding: '16px 0' }}>
            <Divider color={ZenColors.blue} />
          </div>
          <PriceRow label="Prix unitaire:" value={`${money(unitPrice)} FCFA`} />
          {detail && (
            <div style={{ paddingTop: 8, fontSize: 15, color: ZenColors.inkSoft }}>
              Consommation : {detail}
            </div>
          )}
          <div style={{ height: 10 }} />
          <PriceRow label="Taxes:" value="0 FCFA" />
          <div style={{ height: 16 }} />
          <PriceRow label="Total à payer:" value={`${money(total)} FCFA`} strong />
        </OutlinedPanel>
        <div style={{ height: 16 }} />
        <OutlinedPanel padding="12px 10px" style={{ display: 'flex', alignItems: 'center' }}>
          <ZenCardThumbnail width={80} />
          <div style={{ width: 14 }} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 16, fontWeight: 600 }}>{card?.owner ?? 'Aucune ZenCard'}</div>
            {card && (
              <ScaleDown>
                <span style={{ fontSize: 15, fontWeight: 700, color: ZenColors.blue }}>{card.number}</span>
              </ScaleDown>
            )}
          </div>
          <div style={{ width: 8 }} />
          <PillButton label="Modifier" onClick={chooseCard} />
        </OutlinedPanel>
        <div style={{ height: 16 }} />
        <OutlinedPanel padding={0}>
          <button
            type="button"
            role="checkbox"
            aria-checked={gift}
            className="tappable"
            onClick={() => setGift(!gift)}
            style={{ width: '100%', padding: '8px 18px', minHeight: 72, display: 'flex', alignItems: 'center', gap: 16, textAlign: 'left' }}
          >
            <MdCardGiftcard size={40} color={ZenColors.blue} />
            <span style={{ flex: 1, fontSize: 16, fontWeight: 600 }}>L'offrir en tant que cadeau ?</span>
            <Checkbox checked={gift} />
          </button>
        </OutlinedPanel>
        {gift && (
          <OutlinedPanel color="#F4F8FC">
            <ZenField
              hint="Nom et Prénoms du bénéficiaire"
              value={name}
              onChange={setName}
              icon={<MdPersonOutline size={24} color={ZenColors.blue} />}
              error={errors.name}
            />
            <div style={{ height: 12 }} />
            <ZenField
              hint="Téléphone du bénéficiaire"
              value={phone}
              onChange={setPhone}
              inputMode="tel"
              icon={<MdPhoneIphone size={24} color={ZenColors.blue} />}
              error={errors.phone}
            />
          </OutlinedPanel>
        )}
      </div>
    </Scaffold>
  );
}

function PriceRow({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  const style = { fontSize: 18, fontWeight: 600, color: strong ? '#000' : '#777777' };
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
      <span style={style}>{label}</span>
      <span style={style}>{value}</span>
    </div>
  );
}
