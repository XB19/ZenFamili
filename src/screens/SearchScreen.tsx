import { useState, type ReactNode } from 'react';
import { MdArrowBack, MdChevronRight, MdClose, MdSearch } from 'react-icons/md';

import { placeTitle, type Brand, type Product } from '../models';
import { useNav } from '../navigation';
import { appState, useAppState } from '../state/appState';
import { softShadow, ZenColors } from '../theme';
import { useUi } from '../ui';
import { money } from '../utils/format';
import { RoundButton, SectionHead } from '../widgets/common';
import { ProductImage } from '../widgets/kit';
import { Scaffold } from '../widgets/scaffold';
import { openCategory, ProductScreen } from './CatalogScreens';
import { CategoryIcon } from './HomeScreen';
import { PlaceRow, showPlaceSheet } from './PlaceViews';

interface Found {
  product: Product;
  brand?: Brand;
  where: string;
}

/** Tous les produits du catalogue, avec leur catégorie. */
function allProducts(): Found[] {
  return appState.categories.flatMap((c) => [
    ...c.products.map((product) => ({ product, brand: c.brand, where: c.title })),
    ...(c.subcategories ?? []).flatMap((s) => s.products.map((product) => ({ product, brand: c.brand, where: `${c.title} · ${s.title}` }))),
  ]);
}

const suggestions = ['Carburant', 'Gaz', 'Pizza', 'Poulet', 'Oasis'];

export function SearchScreen() {
  useAppState();
  const nav = useNav();
  const ui = useUi();
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const products = q ? allProducts().filter((f) => `${f.product.name} ${f.product.subtitle} ${f.where}`.toLowerCase().includes(q)) : [];
  const categories = q ? appState.categories.filter((c) => `${c.title} ${c.subtitle}`.toLowerCase().includes(q)) : [];
  const places = q ? appState.places.filter((p) => `${placeTitle(p)} ${p.city}`.toLowerCase().includes(q)) : [];
  const none = q && products.length + categories.length + places.length === 0;

  return (
    <Scaffold
      barHeight={72}
      bar={
        <div className="app-bar-row" style={{ padding: '0 16px 0 14px', gap: 10 }}>
          <RoundButton label="Retour" onClick={nav.pop}>
            <MdArrowBack size={22} />
          </RoundButton>
          <label className="zen-field" style={{ flex: 1, minHeight: 48, borderRadius: 999 }}>
            <span className="zen-field-icon" style={{ width: 42 }}>
              <MdSearch size={22} />
            </span>
            <input
              className="zen-field-input"
              style={{ padding: '12px 0' }}
              autoFocus
              placeholder="Produit, station, restaurant…"
              aria-label="Rechercher"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {query && (
              <button type="button" className="icon-button" aria-label="Effacer" onClick={() => setQuery('')} style={{ width: 42, height: 42 }}>
                <MdClose size={20} />
              </button>
            )}
          </label>
        </div>
      }
    >
      <div style={{ padding: '8px 0 24px' }}>
        {!q && (
          <div style={{ padding: '6px 16px' }}>
            <SectionHead title="Suggestions" />
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {suggestions.map((s) => (
                <button key={s} type="button" className="chip" onClick={() => setQuery(s)} style={{ marginBottom: 8 }}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}
        {none && <div style={{ padding: '60px 24px', textAlign: 'center', fontSize: 16, fontWeight: 500, color: ZenColors.muted }}>Aucun résultat pour « {query.trim()} ».</div>}
        {categories.length > 0 && (
          <div style={{ padding: '6px 16px 10px' }}>
            <SectionHead title="Catégories" />
            {categories.map((c) => (
              <ResultRow
                key={c.title}
                image={<CategoryIcon category={c} size={36} />}
                title={c.title}
                text={c.subtitle}
                onClick={() => openCategory(nav, c)}
              />
            ))}
          </div>
        )}
        {products.length > 0 && (
          <div style={{ padding: '6px 16px 10px' }}>
            <SectionHead title="Produits" />
            {products.map((f) => (
              <ResultRow
                key={`${f.where}/${f.product.name}`}
                image={<ProductImage src={f.product.images[0]} size={44} />}
                title={f.product.name}
                text={f.where}
                value={f.product.freeAmount ? 'Montant libre' : `${money(f.product.price)} F`}
                onClick={() => nav.push(<ProductScreen product={f.product} brand={f.brand} />)}
              />
            ))}
          </div>
        )}
        {places.length > 0 && (
          <div style={{ paddingTop: 6 }}>
            <SectionHead title="Lieux" style={{ padding: '0 20px 10px' }} />
            {places.map((p) => (
              <PlaceRow key={p.id} place={p} onClick={() => showPlaceSheet(ui, p)} />
            ))}
          </div>
        )}
      </div>
    </Scaffold>
  );
}

function ResultRow(props: { image: ReactNode; title: string; text: string; value?: string; onClick: () => void }) {
  return (
    <button
      type="button"
      className="tappable"
      onClick={props.onClick}
      style={{
        width: '100%',
        marginBottom: 10,
        padding: 10,
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        textAlign: 'left',
        background: '#fff',
        border: `1px solid ${ZenColors.line}`,
        borderRadius: 18,
        boxShadow: softShadow,
      }}
    >
      <span style={{ width: 56, height: 56, flexShrink: 0, borderRadius: 14, background: ZenColors.page, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {props.image}
      </span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span className="clamp-1" style={{ display: 'block', fontSize: 16, fontWeight: 800 }}>
          {props.title}
        </span>
        <span className="clamp-1" style={{ display: 'block', fontSize: 13.5, color: ZenColors.muted }}>
          {props.text}
        </span>
      </span>
      {props.value && <span style={{ fontSize: 14.5, fontWeight: 800, color: ZenColors.blue, whiteSpace: 'nowrap' }}>{props.value}</span>}
      <MdChevronRight size={22} color={ZenColors.muted} />
    </button>
  );
}
