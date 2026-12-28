// The list of themes, and the page of one theme with its stories.
import { h, hashFor, link } from '../util.js';
import { db, element, STATE, THEME_TYPE, CONFIDENCE } from '../data.js';
import { status, swatch, cite, sourceList, passage, figure, gate, linkRow, saveButton, noteBox, textBox, traditionLink } from '../ui.js';

const MAX = 4;

export function themesPage(view, at) {
  const groups = db.index.themeGroups;
  view.replaceChildren(h('article', { class: 'page' }, h('h1', {}, 'Themes'),
    h('p', { class: 'lead' }, 'A theme is a story, an idea, or a structure that appears in more than one tradition. Each theme page shows the agreement and the disagreement.'),
    h('p', {}, `The atlas has ${db.themes.size} themes in ${groups.length} groups. You can also start from the `, link('#/bible', 'list of Bible stories'), '.'),
    h('nav', { class: 'chips', 'aria-label': 'Groups of themes' }, groups.map((g) => h('a', { class: 'chip', href: hashFor('themes', `group-${g.id}`) }, g.name))),
    groups.map((g) => h('section', { id: `group-${g.id}` }, h('h2', {}, g.name),
      h('ul', { class: 'cards' }, g.themes.map((id) => db.themes.get(id)).map((t) => h('li', {}, h('a', { class: 'card', href: hashFor('theme', t.id) },
        h('strong', {}, t.name), h('span', {}, t.summary), h('small', {}, `${THEME_TYPE[t.type]} · ${t.versions.length} traditions`)))))))));
  return { title: 'Themes', at };
}

export function themePage(view, id, params) {
  const theme = db.themes.get(id);
  if (!theme) return false;
  const has = (v) => theme.versions.some((x) => x.id === v);
  const wanted = (params.get('compare') ?? '').split(',').filter(has).slice(0, MAX);
  const current = theme.versions.find((v) => v.id === params.get('v')) ?? theme.versions.find((v) => v.id === wanted[0]) ?? theme.versions[0];
  const compare = wanted.length ? wanted : [...new Set([current.id, ...theme.versions.map((v) => v.id)])].slice(0, 2);
  const T = (v) => db.traditions.get(v.traditionId);
  const isStory = theme.type === 'story';

  const picker = h('nav', { class: 'chips', 'aria-label': 'Versions' }, theme.versions.map((v) =>
    h('a', { href: hashFor('theme', id, { v: v.id }), class: 'chip', 'aria-current': v === current ? 'true' : null }, swatch(T(v)), T(v).name)));

  const story = h('section', { class: 'story', id: 'story' },
    h('h2', {}, current.title),
    h('p', { class: 'tags' }, traditionLink(T(current)), h('span', {}, current.date.label), !current.dateChecked && h('span', { class: 'status status-draft', title: 'The date comes from general knowledge. Nobody compared it with a source yet.' }, 'Date not checked'), status(current.status), saveButton(`version:${current.id}`)),
    gate(current.sensitivity, current.title, () => h('div', { class: 'storygrid' },
      h('div', {},
        h('h3', {}, isStory ? 'Retelling' : 'In short'),
        isStory && h('p', { class: 'muted small' }, 'This is a retelling in simple language, not scripture.'),
        h('p', { class: 'retelling' }, current.retelling),
        current.note && h('p', { class: 'aside' }, current.note),
        cite(current.sourceIds)),
      h('div', {},
        figure(current.image),
        current.passages.length > 0 && [h('h3', {}, 'Source text'), current.passages.map(passage)],
        current.paraphraseNote && h('p', { class: 'aside' }, current.paraphraseNote)))));

  const setCompare = (list) => { location.hash = hashFor('theme', id, { v: current.id, compare: list.join(','), at: 'compare' }); };
  const compared = compare.map((v) => db.versions.get(v));
  const table = h('section', { id: 'compare' }, h('h2', {}, 'Side by side'),
    h('p', { class: 'muted' }, 'Select two to four versions.'),
    h('div', { class: 'chips' }, theme.versions.map((v) => {
      const on = compare.includes(v.id);
      return h('button', { class: 'chip', 'aria-pressed': String(on), disabled: on ? compare.length <= 2 : compare.length >= MAX, onclick: () => setCompare(on ? compare.filter((c) => c !== v.id) : [...compare, v.id]) }, swatch(T(v)), T(v).name);
    })),
    h('div', { class: 'scroll', tabindex: '0', role: 'region', 'aria-label': 'Comparison table' }, h('table', { class: 'compare' },
      h('thead', {}, h('tr', {}, h('td', {}), compared.map((v) => h('th', { scope: 'col' }, v.title, h('small', {}, T(v).name))))),
      h('tbody', {}, theme.elements.map((e) => h('tr', {}, h('th', { scope: 'row' }, e.name), compared.map((v) => {
        const c = element(v.elements[e.id]);
        return h('td', { class: `s-${c.state}` }, h('b', {}, STATE[c.state]), c.note && h('span', {}, c.note));
      })))))));

  const rest = Object.entries(theme.coverage);
  view.replaceChildren(h('article', { class: 'page' },
    h('p', { class: 'crumb' }, link('#/themes', 'All themes'), ' · ', link(hashFor('river', null, { theme: id }), 'Show on the river')),
    h('h1', {}, theme.name), h('p', { class: 'lead' }, theme.summary),
    h('p', { class: 'row' }, saveButton(`theme:${id}`), status(theme.status)),
    gate(theme.sensitivity, theme.name, () => h('div', {},
      picker, story,
      h('section', { class: 'agree' }, h('div', {}, h('h2', {}, 'Where they agree'), h('p', {}, theme.agree)), h('div', {}, h('h2', {}, 'Where they disagree'), h('p', {}, theme.disagree))),
      table,
      theme.path && h('section', {}, h('h2', {}, isStory ? 'Possible path of the story' : 'In time'),
        h('ol', { class: 'events' }, theme.path.map((p) => h('li', {}, h('span', { class: 'when' }, p.date), h('div', {}, h('p', {}, p.text, ' ', link(hashFor('theme', id, { v: p.versionId }), 'Read it')), h('span', { class: 'conf', title: CONFIDENCE[p.confidence].text }, CONFIDENCE[p.confidence].name), ' ', cite(p.sourceIds)))))),
      h('section', {}, h('h2', {}, 'Connections and their causes'), h('ul', { class: 'plain' }, db.links.filter((l) => l.themeId === id).map((l) => linkRow(l, true)))),
      rest.length > 0 && h('section', {}, h('h2', {}, 'Other traditions'),
        h('p', { class: 'muted' }, '“Not found” describes the sources of this atlas. It is not proof that the tradition has no such idea.'),
        h('ul', { class: 'coverage' }, rest.map(([t, s]) => h('li', {}, traditionLink(db.traditions.get(t)), ` ${STATE[s]}. `, theme.coverageNotes[t] && h('span', { class: 'muted' }, theme.coverageNotes[t]), theme.coverageSources[t] && cite(theme.coverageSources[t]))))),
      h('section', { id: 'reflection' }, h('h2', {}, 'Questions for you'), h('p', { class: 'muted' }, 'There is no correct answer. Your text stays in this browser.'),
        theme.reflection.map((q, i) => textBox('reflections', `${id}:${i}`, q))),
      h('section', {}, h('h2', {}, 'Sources'), sourceList([...(theme.sourceIds ?? []), ...Object.values(theme.coverageSources).flat(), ...theme.versions.flatMap((v) => [...v.sourceIds, ...v.passages.map((p) => p.sourceId)]), ...db.links.filter((l) => l.themeId === id).flatMap((l) => l.sourceIds)])),
      noteBox(`theme:${id}`)))));

  // Go to the part that the address names.
  const at = params.get('at') ?? (params.has('v') ? 'story' : params.has('compare') ? 'compare' : null);
  return { title: theme.name, at };
}
