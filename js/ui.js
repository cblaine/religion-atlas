// Parts that several pages use.
import { h, add, link, hashFor, year } from './util.js';
import { db, ends, CAUSE, CONFIDENCE, LINEAGE, FAMILY_COLOR } from './data.js';
import * as store from './store.js';

const STATUS = {
  draft: ['Unchecked draft', 'Nobody compared this text with a source yet.'],
  'source-checked': ['Source-checked', 'The claims were compared with the listed sources.'],
  reviewed: ['Reviewed', 'The owner of the project read and approved this text.']
};

export function status(s) {
  const [name, title] = STATUS[s] ?? STATUS.draft;
  return h('span', { class: `status status-${s ?? 'draft'}`, title }, name);
}

export function swatch(traditionOrFamily) {
  const fam = traditionOrFamily.family ?? traditionOrFamily.id;
  return h('i', { class: 'swatch', style: `background:${FAMILY_COLOR[fam]}`, 'aria-hidden': 'true' });
}

export const traditionLink = (t) => h('a', { class: 'tlink', href: hashFor('tradition', t.id) }, swatch(t), t.name);

export function cite(ids) {
  if (!ids?.length) return h('span', { class: 'cite cite-none' }, 'No source yet');
  return h('span', { class: 'cite' }, 'Source: ', ids.map((id, i) => {
    const s = db.sources.get(id);
    return [i ? '; ' : '', h('a', { href: s.url, target: '_blank', rel: 'noopener noreferrer' }, s.title)];
  }));
}

const RIGHTS = { copyright: '', 'public-domain': 'public domain', 'CC-BY-SA': 'CC BY-SA', 'CC-BY-NC': 'CC BY-NC' };
const KIND = { academic: 'Academic or institutional', tradition: 'Text of a tradition', reference: 'Reference work' };

export function sourceList(ids) {
  const unique = [...new Set(ids)];
  if (!unique.length) return h('p', { class: 'muted' }, 'This entry has no sources yet.');
  return h('ul', { class: 'sources' }, unique.map((id) => {
    const s = db.sources.get(id);
    const info = [KIND[s.perspective], s.authors.join(', '), s.year, RIGHTS[s.rights], s.checkedOn && `opened ${s.checkedOn}`];
    return h('li', {}, h('a', { href: s.url, target: '_blank', rel: 'noopener noreferrer' }, s.title), h('small', {}, info.filter(Boolean).join(' · ')));
  }));
}

export function passage(p) {
  const s = db.sources.get(p.sourceId);
  return h('figure', { class: 'passage' },
    h('blockquote', {}, p.text),
    h('figcaption', {}, p.locator, '. ', p.translation, '. ', h('a', { href: s.url, target: '_blank', rel: 'noopener noreferrer' }, 'Read the full text')));
}

const SENS = {
  'sacred-image': 'images of sacred persons', 'restricted-knowledge': 'restricted knowledge', 'human-remains': 'human remains',
  violence: 'violence', 'sexual-content': 'sexual content', 'living-dispute': 'living disputes', distress: 'a wish to die or a chosen death'
};

// Hides content until the user selects "Show". `build` runs only then, so an image does not download before.
export function gate(sens, title, build) {
  if (!sens) return build();
  const box = h('div', { class: 'gate' });
  const open = () => { box.className = 'gate gate-open'; box.replaceChildren(build()); };
  const ask = () => {
    const always = h('input', { type: 'checkbox' });
    box.className = 'gate';
    box.replaceChildren(
      h('p', { class: 'gate-title' }, `Content warning: ${title}`),
      h('p', {}, sens.reason),
      h('div', { class: 'row' },
        h('button', { class: 'btn', onclick: () => {
          if (always.checked) store.change((d) => { d.alwaysShow[sens.type] = true; });
          open();
        } }, 'Show'),
        h('button', { class: 'btn', onclick: hide }, 'Do not show')),
      h('label', { class: 'check' }, always, ` Always show content of this type (${SENS[sens.type]})`));
  };
  const hide = () => {
    box.className = 'gate gate-hidden';
    box.replaceChildren(h('span', {}, `Hidden: ${title}. `), h('button', { class: 'textbtn', onclick: ask }, 'Show the warning again'));
  };
  if (store.read().alwaysShow[sens.type]) open(); else ask();
  return box;
}

export function figure(img) {
  if (!img) return null;
  return gate(img.sensitivity, 'historical image', () => h('figure', { class: 'plate' },
    h('img', { src: `images/${img.file}`, alt: img.alt, loading: 'lazy' }),
    h('figcaption', {}, img.caption, ' ', h('a', { href: img.url, target: '_blank', rel: 'noopener noreferrer' }, img.credit), `, ${img.license}.`)));
}

export function causeTag(l) {
  if (l.group === 'lineage') return h('span', { class: 'cause', title: LINEAGE[l.type].text }, LINEAGE[l.type].name);
  const c = CAUSE[l.cause];
  return h('span', { class: 'cause', title: c.text }, h('b', { style: `color:${c.color}`, 'aria-hidden': 'true' }, c.icon), ' ', c.name);
}

export function lineSample(l) {
  const c = CONFIDENCE[l.confidence];
  const color = l.group === 'parallel' ? CAUSE[l.cause].color : 'var(--c-unknown)';
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('width', 44); svg.setAttribute('height', 8); svg.setAttribute('aria-hidden', 'true');
  const line = document.createElementNS(ns, 'line');
  for (const [k, v] of Object.entries({ x1: 2, x2: 42, y1: 4, y2: 4, stroke: color, 'stroke-width': 3, 'stroke-linecap': c.dash === '1.5 5' ? 'round' : 'butt' })) line.setAttribute(k, v);
  if (c.dash) line.setAttribute('stroke-dasharray', c.dash);
  svg.append(line);
  return svg;
}

export const confidenceTag = (l) => h('span', { class: 'conf', title: CONFIDENCE[l.confidence].text }, lineSample(l), ' ', CONFIDENCE[l.confidence].name);

export function linkTitle(l) {
  const [a, b] = ends(l);
  return `${a.name} ${l.directed ? '→' : '↔'} ${b.name}`;
}

export function linkRow(l, hideTheme = false) {
  const theme = !hideTheme && l.themeId && db.themes.get(l.themeId);
  return h('li', { class: 'linkrow' },
    h('a', { href: hashFor('link', l.id) }, linkTitle(l)),
    h('span', { class: 'tags' }, causeTag(l), confidenceTag(l), theme && h('span', { class: 'muted' }, theme.name)));
}

// The full explanation of one link. The link page and the side panel of the river use it.
export function linkBody(l) {
  const box = h('div', { class: 'linkbody' });
  add(box, [
    h('p', { class: 'tags' }, causeTag(l), confidenceTag(l), status(l.status)),
    h('p', { class: 'muted small' }, l.confidence === 'strong' ? '' : 'Proposed explanation: ', l.group === 'parallel' ? CAUSE[l.cause].text : LINEAGE[l.type].text, ' Evidence: ', CONFIDENCE[l.confidence].text)
  ]);
  if (l.group === 'lineage') add(box, h('p', { class: 'muted small' }, `Approximate time: ${year(l.year)}.`));
  if (l.themeId) {
    const [a, b] = [db.versions.get(l.from), db.versions.get(l.to)];
    add(box, h('p', {}, link(hashFor('theme', l.themeId, { v: a.id }), a.title), ' and ', link(hashFor('theme', l.themeId, { v: b.id }), b.title), '. ',
      link(hashFor('theme', l.themeId, { compare: `${a.id},${b.id}` }), 'Compare them side by side')));
  }
  add(box, h('p', {}, l.explanation));
  if (l.arguments) add(box, [h('h3', {}, 'The arguments'), h('ul', {}, l.arguments.map((a) => h('li', {}, a)))]);
  if (l.same) {
    add(box, h('div', { class: 'two' },
      h('div', {}, h('h3', {}, 'The same'), h('ul', {}, l.same.map((s) => h('li', {}, s)))),
      h('div', {}, h('h3', {}, 'Different'), h('ul', {}, l.different.map((s) => h('li', {}, s))))));
  }
  add(box, [h('h3', {}, 'Sources'), sourceList(l.sourceIds)]);
  return box;
}

export function saveButton(key) {
  const btn = h('button', { class: 'btn save', type: 'button' });
  const paint = () => {
    const on = !!store.read().saved[key];
    btn.textContent = on ? '★ Saved' : '☆ Save';
    btn.setAttribute('aria-pressed', String(on));
  };
  btn.addEventListener('click', () => { store.change((d) => { if (d.saved[key]) delete d.saved[key]; else d.saved[key] = true; }); paint(); });
  paint();
  return btn;
}

export function textBox(group, key, label, rows = 3) {
  const id = `t-${group}-${key}`.replace(/[^\w-]/g, '-');
  const state = h('small', { class: 'muted', role: 'status' });
  const area = h('textarea', { id, rows: String(rows) });
  area.value = store.read()[group][key] ?? '';
  let timer;
  const save = () => {
    clearTimeout(timer);
    timer = null;
    state.textContent = store.setText(group, key, area.value) ? 'Saved in this browser.' : 'The browser did not save this text. Copy it before you leave.';
  };
  area.addEventListener('input', () => { state.textContent = ''; clearTimeout(timer); timer = setTimeout(save, 500); });
  area.addEventListener('blur', () => { if (timer) save(); });
  // If the page changes before the timer ends, save immediately.
  addEventListener('hashchange', () => { if (timer) save(); }, { once: true });
  addEventListener('pagehide', () => { if (timer) save(); }, { once: true });
  return h('div', { class: 'textbox' }, h('label', { for: id }, label), area, state);
}

export const noteBox = (key) => h('details', { class: 'notes', open: !!store.read().notes[key] },
  h('summary', {}, 'My note'), textBox('notes', key, 'Only you can see this note. It stays in this browser.'));

// Finds the title and address of a saved entry or a note.
export function entry(key) {
  const [type, id] = key.split(':');
  const t = { tradition: db.traditions, theme: db.themes, link: db.linkById, version: db.versions }[type]?.get(id);
  if (!t) return null;
  if (type === 'link') return { type: 'Connection', title: linkTitle(t), href: hashFor('link', id) };
  if (type === 'version') return { type: 'Story', title: t.title, href: hashFor('theme', t.themeId, { v: id }) };
  return { type: type === 'theme' ? 'Theme' : 'Tradition', title: t.name, href: hashFor(type, id) };
}
