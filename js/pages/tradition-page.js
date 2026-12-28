// The full page of one tradition.
import { h, hashFor, link, year } from '../util.js';
import { db, detail, load, linksOf, versionsOf, startText, CAUSE } from '../data.js';
import { status, swatch, cite, sourceList, gate, figure, linkRow, saveButton, noteBox } from '../ui.js';

const bullets = (items) => h('ul', {}, items.map((i) => h('li', {}, i)));

export async function traditionPage(view, id) {
  const t = db.traditions.get(id);
  if (!t) return false;
  const [d, questions, pairs, daily] = await Promise.all([t.tier === 1 ? detail(id) : null, ...['questions.json', 'pairs.json', 'daily.json'].map(load)]);
  const versions = versionsOf(id);
  const links = linksOf(id);
  const lineage = links.filter((l) => l.group === 'lineage');
  const claims = (list) => list.map((c) => h('div', { class: 'claim' }, h('p', {}, c.text), cite(c.sourceIds)));

  view.replaceChildren(h('article', { class: 'page' },
    h('p', { class: 'crumb' }, link(hashFor('river', null, { t: id }), 'Show on the river')),
    h('h1', {}, swatch(t), t.name),
    h('p', { class: 'row' }, saveButton(`tradition:${id}`), status(d ? d.status : t.dateStatus)),
    h('dl', { class: 'facts' },
      h('div', {}, h('dt', {}, 'Region'), h('dd', {}, t.region)),
      h('div', {}, h('dt', {}, 'Start'), h('dd', {}, t.start.label), startText(t) && h('dd', { class: 'muted small' }, startText(t))),
      h('div', {}, h('dt', {}, t.end ? 'End' : 'Today'), h('dd', {}, t.end ? t.end.label : 'Living tradition', t.revival && ` · ${t.revival.label} from ${year(t.revival.from)}`, t.mixedFrom && ` · ${t.mixedFrom.label}`)),
      h('div', {}, h('dt', {}, 'Related names'), h('dd', {}, t.otherNames.join(', ')))),

    t.tier === 2
      ? [gate(t.sensitivity, t.name, () => h('p', { class: 'lead' }, t.summary)), h('p', { class: 'muted' }, 'This is a short entry. Its text and dates are not checked yet.')]
      : [
        h('p', { class: 'lead' }, d.summary),
        h('nav', { class: 'chips', 'aria-label': 'Comparisons' }, pairs.filter((p) => p.a === id || p.b === id).map((p) => db.traditions.get(p.a === id ? p.b : p.a)).map((o) =>
          h('a', { class: 'chip', href: hashFor('compare', null, { tab: 'pair', a: id, b: o.id }) }, swatch(o), `Compare with ${o.name}`)), h('a', { class: 'chip', href: hashFor('compare', null, { tab: 'pair', a: id }) }, 'Compare with another tradition')),
        figure(d.image),
        h('section', {}, h('h2', {}, 'Origin: two accounts'), status(d.origin.status),
          h('div', { class: 'accounts' },
            h('div', {}, h('h3', {}, 'The tradition says'), claims(d.origin.tradition)),
            h('div', {}, h('h3', {}, 'Historians say'), claims(d.origin.historians)))),
        d.figures && h('section', {}, h('h2', {}, 'Gods and main figures'),
          h('dl', { class: 'answers' }, d.figures.map((f) => h('div', {}, h('dt', {}, h('strong', {}, f.name)), h('dd', {}, f.text, ' ', cite(f.sourceIds)))))),
        h('section', {}, h('h2', {}, 'Important events'),
          h('ol', { class: 'events' }, d.events.map((e) => h('li', {}, h('span', { class: 'when' }, year(e.year)), h('div', {}, h('strong', {}, e.label), h('p', {}, e.text), cite(e.sourceIds)))))),
        h('section', {}, h('h2', {}, 'Main branches'), status('draft'),
          h('ul', { class: 'branches' }, d.branches.map((b) => h('li', {}, h('strong', {}, b.name), ` (from ${year(b.from)}${b.to < 2026 ? ` to ${year(b.to)}` : ''}). `, b.text)))),
        h('section', {}, h('h2', {}, 'Teachings and life'), status('draft'),
          h('div', { class: 'grid4' },
            h('div', {}, h('h3', {}, 'Main teachings'), bullets(d.teachings)), h('div', {}, h('h3', {}, 'Texts'), bullets(d.texts)),
            h('div', {}, h('h3', {}, 'Practices'), bullets(d.practices)), h('div', {}, h('h3', {}, 'Places'), bullets(d.places)))),
        h('section', {}, h('h2', {}, 'Answers to the large questions'), status('draft'),
          h('dl', { class: 'answers' }, questions.map((q) => h('div', {}, h('dt', {}, link(hashFor('compare', null, { tab: 'questions', q: q.id }), q.question)), h('dd', {}, q.answers[id].text))))),
        h('section', {}, h('h2', {}, 'Daily life'),
          h('dl', { class: 'answers' }, daily.map((q) => h('div', {}, h('dt', {}, link(hashFor('compare', null, { tab: 'daily', q: q.id }), q.question)), h('dd', {}, gate(q.sensitivity, q.question, () => h('span', {}, q.answers[id].text, ' ', cite(q.answers[id].s)))))))),
        d.sensitivityNotes && h('section', {}, h('h2', {}, 'Sensitive subjects'), d.sensitivityNotes.map((n) => gate(n, n.title, () => h('div', { class: 'claim' }, h('h3', {}, n.title), h('p', {}, n.text), status('draft')))))
      ],

    versions.length > 0 && h('section', {}, h('h2', {}, 'Stories, ethics, practices, and places'),
      ['judaism', 'christianity'].includes(id) && h('p', {}, 'The ', link('#/bible', 'list of Bible stories'), ' shows the passages in the order of the books, with their parallels.'),
      h('ul', { class: 'cards' }, versions.map((v) => h('li', {}, h('a', { class: 'card', href: hashFor('theme', v.themeId, { v: v.id }) }, h('small', {}, db.themes.get(v.themeId).name), h('strong', {}, v.title), h('span', {}, v.date.label)))))),

    links.length > 0 && h('section', {}, h('h2', {}, 'Connections'),
      lineage.length > 0 && [h('h3', {}, 'History'), h('ul', { class: 'plain' }, lineage.map((l) => linkRow(l)))],
      Object.keys(CAUSE).map((c) => {
        const group = links.filter((l) => l.cause === c);
        return group.length > 0 && [h('h3', {}, `Similar ideas: ${CAUSE[c].name.toLowerCase()}`), h('ul', { class: 'plain' }, group.map((l) => linkRow(l)))];
      })),
    d && h('section', {}, h('h2', {}, 'Sources'), sourceList(d.sourceIds)),
    noteBox(`tradition:${id}`)
  ));
  return t.name;
}
