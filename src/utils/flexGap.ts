/** Chromium 83 (le WebView de l'émulateur API 30) ignore `gap` dans les flexbox :
 * les éléments s'y collent. Sur ces navigateurs seulement, on remplace l'écart
 * par des marges sur les enfants. Ailleurs, ce module ne fait rien. */

function supportsFlexGap() {
  const box = document.createElement('div');
  box.style.cssText = 'display:flex;flex-direction:column;row-gap:1px;position:absolute;visibility:hidden';
  box.appendChild(document.createElement('div'));
  box.appendChild(document.createElement('div'));
  document.body.appendChild(box);
  const ok = box.scrollHeight === 1;
  box.remove();
  return ok;
}

const done = new WeakMap<HTMLElement, string>();

function patch(el: HTMLElement) {
  const cs = getComputedStyle(el);
  if (cs.display !== 'flex' && cs.display !== 'inline-flex') return;
  const column = cs.flexDirection.startsWith('column');
  const gap = parseFloat(column ? cs.rowGap : cs.columnGap) || 0;
  const key = `${column}|${gap}|${el.childElementCount}`;
  if (done.get(el) === key) return;
  done.set(el, key);
  let first = true;
  for (const child of Array.from(el.children) as HTMLElement[]) {
    const ccs = getComputedStyle(child);
    if (ccs.position === 'absolute' || ccs.position === 'fixed' || ccs.display === 'none') continue;
    const prop = column ? 'marginTop' : 'marginLeft';
    // Respecte une marge déjà posée par le composant.
    if (child.dataset.gapMargin == null && child.style[prop]) continue;
    child.style[prop] = first || gap === 0 ? '' : `${gap}px`;
    child.dataset.gapMargin = '';
    first = false;
  }
}

/** Sélectionne les conteneurs susceptibles d'avoir un `gap`. */
const SELECTOR = '[style*="gap"], .chips, .otp, .pin-dots, .text-button, .zen-fab, .cart-fab, .status-pill, .outlined-button, .dialog-actions, .map-controls, .list-tile, .stack, .row';

export function installFlexGapFallback() {
  if (supportsFlexGap()) return;
  let scheduled = false;
  const run = () => {
    scheduled = false;
    document.querySelectorAll<HTMLElement>(SELECTOR).forEach(patch);
  };
  const schedule = () => {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(run);
  };
  new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'class'] });
  schedule();
}
