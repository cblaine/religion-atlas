// The home page: filters, the river, the side panel, the legend, and the list view.
import { h, fill, hashFor, link, narrow, year } from '../util.js';
import { db, detail, ends, linksOf, startText, CAUSE, CONFIDENCE } from '../data.js';
import { status, swatch, traditionLink, saveButton, linkRow, linkBody, linkTitle, causeTag, confidenceTag, lineSample, gate } from '../ui.js';
import { createRiver } from '../river.js';
import * as store from '../store.js';

const LIMIT = 40;
// These settings stay when the user goes to another page and comes back.
const filters = { family: '', cause: '', confidence: '', small: false, all: false, expanded: new Set() };

// An option is [value, text]. A group of options is { name, options }.
const select = (label, value, options, onchange) => {
  const draw = (o) => (o.options ? h('optgroup', { label: o.name }, o.options.map(draw)) : h('option', { value: o[0], selected: o[0] === value }, o[1]));
  return h('label', { class: 'field' }, h('span', {}, label), h('select', { onchange: (e) => onchange(e.target.value) }, options.map(draw)));
};

export function riverPage(view, params) {
  const controls = h('div', { class: 'controls' });
  const host = h('div', { class: 'river-host' });
  const panel = h('aside', { class: 'panel', 'aria-label': 'Details', hidden: true });
  const stage = h('div', { class: 'stage' }, host, panel);
  const legend = h('div', { class: 'legend' });
  const list = h('div', {});
  let river = null, current = params;

  const go = (changes) => {
    const p = Object.fromEntries(current);
    location.hash = hashFor('river', null, { ...p, ...changes });
  };

  fill(view,
    h('h1', { class: 'sr' }, 'Timeline river of religions'),
    welcome(),
    controls, stage, legend, list
  );

  function welcome() {
    if (store.read().visited) return null;
    const box = h('section', { class: 'welcome' });
    const done = () => { store.change((d) => { d.visited = true; }); box.remove(); };
    box.append(
      h('h2', {}, 'Welcome to the atlas'),
      h('p', {}, 'Each stream is a religious tradition. Time goes from left to right. The curves show how traditions started and influenced each other. Select a theme to see a story or an idea in many traditions.'),
      h('div', { class: 'row' },
        h('button', { class: 'btn primary', onclick: done }, 'Explore the river'),
        h('a', { class: 'btn', href: '#/paths', onclick: done }, 'Take a guided path'),
        h('a', { class: 'btn', href: '#/about', onclick: done }, 'Read how the atlas works')));
    return box;
  }

  function toggleBranches(id) {
    if (filters.expanded.has(id)) filters.expanded.delete(id); else filters.expanded.add(id);
    update(current);
  }

  function update(p) {
    current = p;
    const theme = db.themes.get(p.get('theme')) ?? null;
    const chosen = db.traditions.get(p.get('t')) ?? null;
    const chosenLink = db.linkById.get(p.get('link')) ?? null;
    const small = filters.small || chosen?.tier === 2 || (chosenLink && ends(chosenLink).some((t) => t.tier === 2));

    const inFamily = (t) => !filters.family || t.family === filters.family;
    const visible = db.index.traditions.filter((t) => (t.tier === 1 || small) && (inFamily(t) || t.id === chosen?.id));
    const passes = (l) => (!filters.confidence || CONFIDENCE[l.confidence].rank >= CONFIDENCE[filters.confidence].rank);
    const lineage = db.links.filter((l) => l.group === 'lineage' && passes(l));
    let parallel = db.links.filter((l) => l.group === 'parallel' && passes(l) && (!filters.cause || l.cause === filters.cause)
      && (theme ? l.themeId === theme.id : chosen ? ends(l).some((t) => t.id === chosen.id) : l.id === chosenLink?.id));
    parallel.sort((a, b) => CONFIDENCE[b.confidence].rank - CONFIDENCE[a.confidence].rank);
    const total = parallel.length;
    if (!filters.all) parallel = parallel.slice(0, LIMIT);

    drawControls(theme, small, total);
    drawPanel(theme, chosen, chosenLink);
    drawLegend(theme || chosen, theme);
    drawList(visible);

    if (narrow()) { river?.destroy(); river = null; stage.classList.add('nophone'); return; }
    stage.classList.remove('nophone');
    river ??= createRiver(host, {
      onSelect: (id) => go({ t: id === current.get('t') ? null : id, link: null }),
      onLink: (id) => go({ link: id, t: null }),
      onVersion: (v) => { location.hash = hashFor('theme', v.themeId, { v: v.id }); },
      onExpand: toggleBranches
    });
    river.update({ visible, lineage, parallel, theme, selected: chosen?.id ?? null, link: chosenLink?.id ?? null, expanded: filters.expanded });
  }

  function drawControls(theme, small, total) {
    const set = (key) => (v) => { filters[key] = v; update(current); };
    const eras = { '': 'All time', '-3500,-1000': '3500-1000 BCE', '-1000,1': '1000 BCE-1 CE', '1,1000': '1-1000 CE', '1000,2026': '1000 CE-today' };
    const active = document.activeElement?.closest?.('.field, .check')?.textContent;
    fill(controls,
      select('Theme', theme?.id ?? '', [['', 'No theme'], ...db.index.themeGroups.map((g) => ({ name: g.name, options: g.themes.map((id) => [id, db.themes.get(id).name]) }))], (v) => go({ theme: v, link: null, t: null })),
      select('Family', filters.family, [['', 'All families'], ...db.index.families.map((f) => [f.id, f.name])], (v) => {
        filters.family = v;
        if (v && !db.index.traditions.some((t) => t.family === v && t.tier === 1)) filters.small = true;
        update(current);
      }),
      select('Cause of similarity', filters.cause, [['', 'All causes'], ...Object.entries(CAUSE).map(([k, c]) => [k, c.name])], set('cause')),
      select('Evidence', filters.confidence, [['', 'All levels'], ['disputed', 'Disputed or better'], ['probable', 'Probable or better'], ['strong', 'Strong only']], set('confidence')),
      h('label', { class: 'check nophone' }, h('input', { type: 'checkbox', checked: small, onchange: (e) => set('small')(e.target.checked) }), ` Show ${db.index.traditions.filter((t) => t.tier === 2).length} smaller entries`),
      h('div', { class: 'zoomers nophone' },
        h('label', { class: 'field' }, h('span', {}, 'Period'), h('select', { onchange: (e) => {
          if (!e.target.value) river.reset(); else river.era(...e.target.value.split(',').map(Number));
        } }, Object.entries(eras).map(([v, t]) => h('option', { value: v }, t)))),
        h('button', { class: 'btn', title: 'Zoom in (or Ctrl and the mouse wheel)', 'aria-label': 'Zoom in', onclick: () => river.zoomBy(1.6) }, '+'),
        h('button', { class: 'btn', 'aria-label': 'Zoom out', onclick: () => river.zoomBy(1 / 1.6) }, '−'),
        h('button', { class: 'btn', onclick: () => river.reset() }, 'Reset')),
      total > LIMIT && h('button', { class: 'textbtn', onclick: () => { filters.all = !filters.all; update(current); } }, filters.all ? `Show only the ${LIMIT} strongest connections` : `Show all ${total} connections`)
    );
    // The controls are new elements, so give the keyboard focus back.
    if (active) [...controls.querySelectorAll('.field, .check')].find((f) => f.textContent === active)?.querySelector('select, input')?.focus();
  }

  function drawPanel(theme, chosen, chosenLink) {
    const close = h('button', { class: 'close', 'aria-label': 'Close the details', onclick: () => go({ t: null, link: null, theme: chosen || chosenLink ? theme?.id : null }) }, '×');
    let body = null;
    if (chosenLink) body = [h('h2', {}, linkTitle(chosenLink)), linkBody(chosenLink), h('p', { class: 'row' }, link(hashFor('link', chosenLink.id), 'Open the full page', 'btn'), saveButton(`link:${chosenLink.id}`))];
    else if (chosen) body = traditionPanel(chosen);
    else if (theme) body = themePanel(theme);
    panel.hidden = !body;
    stage.classList.toggle('with-panel', !!body);
    if (body) panel.replaceChildren(close, ...body.filter(Boolean)); else panel.replaceChildren();
    panel.scrollTop = 0;
  }

  function traditionPanel(t) {
    const links = linksOf(t.id);
    const summary = h('div', {}, h('p', { class: 'muted' }, 'Loading the summary…'));
    if (t.tier === 2) summary.replaceChildren(gate(t.sensitivity, t.name, () => h('div', {}, h('p', {}, t.summary), status(t.dateStatus))));
    else detail(t.id).then((d) => summary.replaceChildren(h('p', {}, d.summary), status(d.status)))
      .catch(() => summary.replaceChildren(h('p', { class: 'error' }, 'The summary did not load. Open the full page to try again.')));
    return [
      h('h2', {}, swatch(t), t.name),
      h('p', { class: 'muted' }, t.region, '. Start: ', t.start.label, '. ', startText(t), ' ', t.end ? `End: ${t.end.label}. ` : 'Living tradition. ', t.revival && `${t.revival.label}, from ${year(t.revival.from)}. `, t.mixedFrom && `${t.mixedFrom.label}.`),
      summary,
      h('p', { class: 'row' }, link(hashFor('tradition', t.id), 'Open the full page', 'btn primary'),
        t.tier === 1 && h('button', { class: 'btn nophone', onclick: () => toggleBranches(t.id) }, filters.expanded.has(t.id) ? 'Hide branches' : 'Show branches')),
      links.length > 0 && h('h3', {}, `Connections (${links.length})`),
      h('ul', { class: 'plain' }, links.map((l) => linkRow(l)))
    ];
  }

  function themePanel(theme) {
    const links = db.links.filter((l) => l.themeId === theme.id);
    return [
      h('h2', {}, theme.name),
      h('p', {}, theme.summary),
      h('p', { class: 'row' }, link(hashFor('theme', theme.id), 'Open the theme page', 'btn primary')),
      h('h3', {}, `Connections (${links.length})`),
      h('ul', { class: 'plain' }, links.map((l) => linkRow(l, true)))
    ];
  }

  function drawLegend(withParallel, withTheme) {
    const conf = (c) => h('span', { class: 'key' }, lineSample({ group: 'lineage', confidence: c }), CONFIDENCE[c].name);
    fill(legend,
      h('div', { class: 'nophone' }, h('strong', {}, 'Streams'),
        h('span', { class: 'key' }, h('i', { class: 'w w1' }), 'local'), h('span', { class: 'key' }, h('i', { class: 'w w2' }), 'regional'), h('span', { class: 'key' }, h('i', { class: 'w w3' }), 'many regions'),
        h('span', { class: 'key' }, h('i', { class: 'w wdash' }), 'revival or mixed form'),
        h('small', {}, 'Width shows the geographic reach, not the number of followers.')),
      h('div', { class: 'nophone' }, h('strong', {}, 'How sure is the start?'),
        h('span', { class: 'key' }, h('i', { class: 'w wmaybe' }), 'not certain: it started somewhere in the striped part'),
        h('span', { class: 'key' }, h('i', { class: 'w wsoft' }), 'gradual: it grew step by step'),
        h('span', { class: 'key' }, h('b', { class: 'wroots' }, '? ···'), 'older roots without a known date'),
        withTheme && h('span', { class: 'key' }, h('b', { class: 'wrange' }, '├●┤'), 'possible time of a story')),
      h('div', {}, h('strong', {}, 'Evidence'), Object.keys(CONFIDENCE).map(conf)),
      withParallel && h('div', {}, h('strong', {}, 'Cause of similarity'), Object.values(CAUSE).map((c) => h('span', { class: 'key' }, h('b', { style: `color:${c.color}` }, c.icon), h('i', { class: 'w w1', style: `background:${c.color}` }), c.name))),
      h('div', { class: 'nophone' }, h('small', {}, 'Drag to move in time. Use Ctrl and the mouse wheel, or a pinch, to zoom. Events appear when you zoom in. With the keyboard: Tab, Enter, and B for branches.')));
  }

  // The same information as the river, for phones and for screen readers.
  function drawList(visible) {
    const sorted = [...(narrow() ? db.index.traditions.filter((t) => !filters.family || t.family === filters.family) : visible)].sort((a, b) => a.start.earliest - b.start.earliest);
    const table = h('ol', { class: 'timeline' }, sorted.map((t) => {
      const from = db.links.filter((l) => l.group === 'lineage' && l.to === t.id);
      return h('li', {}, h('span', { class: 'when' }, t.start.label), traditionLink(t),
        h('span', { class: 'muted' }, t.region, t.end ? `. Ended: ${t.end.label}` : ''), startText(t) && h('small', { class: 'muted certain' }, startText(t)),
        from.length > 0 && h('ul', { class: 'plain' }, from.map((l) => h('li', {}, 'From ', link(hashFor('link', l.id), ends(l)[0].name), ' ', causeTag(l), ' ', confidenceTag(l)))));
    }));
    const old = list.querySelector('details');
    list.replaceChildren(narrow() ? h('section', {}, h('h2', {}, 'Timeline'), table)
      : h('details', { class: 'aslist', open: !!old?.open }, h('summary', {}, 'Show the river as a list'), table));
  }

  let wasNarrow = narrow();
  const onResize = () => { if (narrow() !== wasNarrow) { wasNarrow = narrow(); update(current); } };
  addEventListener('resize', onResize);
  update(params);
  return { update, destroy() { removeEventListener('resize', onResize); river?.destroy(); } };
}
