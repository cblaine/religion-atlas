// Small helpers. All text goes into the page as text nodes, never as HTML.

export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs ?? {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'style') el.style.cssText = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k in el && typeof v !== 'string') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  add(el, children);
  return el;
}

export function add(el, children) {
  for (const c of [children].flat(Infinity)) {
    if (c == null || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

// Replaces the content of an element. It ignores empty values; replaceChildren writes them as text.
export function fill(el, ...children) {
  el.replaceChildren();
  return add(el, children);
}

export const year =(y) => (y < 0 ? `${-y} BCE` : `${y} CE`);
export const mid = (d) => Math.round((d.earliest + d.latest) / 2);

export const link = (href, text, cls) => h('a', { href, class: cls }, text);

export function announce(text) {
  const live = document.getElementById('live');
  live.textContent = '';
  setTimeout(() => { live.textContent = text; }, 50);
}

export function parseHash() {
  const raw = location.hash.replace(/^#\/?/, '') || 'river';
  const [pathPart, query = ''] = raw.split('?');
  const parts = pathPart.split('/').map((p) => {
    try { return decodeURIComponent(p); } catch { return p; }
  });
  return { page: parts[0], id: parts[1], params: new URLSearchParams(query) };
}

export function hashFor(page, id, params = {}) {
  const q = new URLSearchParams(Object.entries(params).filter(([, v]) => v != null && v !== '')).toString();
  return `#/${page}${id ? `/${id}` : ''}${q ? `?${q}` : ''}`;
}

export const narrow = () => matchMedia('(max-width: 767px)').matches;
