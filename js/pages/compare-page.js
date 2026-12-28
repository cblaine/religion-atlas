// Four ways to compare: shared themes, large questions, daily life, and two religions side by side.
import { h, hashFor, link } from '../util.js';
import { db, ends, load, versionsOf, STATE } from '../data.js';
import { status, cite, gate, linkRow, swatch, traditionLink } from '../ui.js';

const TABS = { themes: 'Shared themes', questions: 'Large questions', daily: 'Daily life', pair: 'Two religions' };
const full = () => db.index.traditions.filter((t) => t.tier === 1);

export async function comparePage(view, params) {
  const tab = TABS[params.get('tab')] ? params.get('tab') : 'themes';
  const tabs = h('nav', { class: 'tabs', 'aria-label': 'Type of comparison' }, Object.entries(TABS).map(([id, name]) =>
    h('a', { href: hashFor('compare', null, { tab: id }), 'aria-current': id === tab ? 'page' : null }, name)));
  const body = tab === 'themes' ? themes(params.get('group')) : tab === 'pair' ? await pair(params.get('a'), params.get('b')) : await questions(tab, params.get('q'));
  view.replaceChildren(h('article', { class: 'page wide' }, h('h1', {}, 'Compare'),
    h('p', { class: 'lead' }, 'Religions agree on much of their ethics. They disagree about large questions. This page gives both the same space.'), tabs, body));
  return 'Compare';
}

function themes(wanted) {
  const groups = db.index.themeGroups;
  const group = groups.find((g) => g.id === wanted) ?? groups[0];
  const all = group.themes.map((id) => db.themes.get(id));
  return h('div', {},
    h('nav', { class: 'chips', 'aria-label': 'Groups of themes' }, groups.map((g) => h('a', { class: 'chip', href: hashFor('compare', null, { group: g.id }), 'aria-current': g === group ? 'true' : null }, g.name))),
    h('div', { class: 'scroll', tabindex: '0', role: 'region', 'aria-label': 'Themes and traditions' }, h('table', { class: 'matrix' },
      h('caption', {}, 'Select a cell to read the story, or the reason for “Partial” and “Not found”. “Not found” describes the sources of this atlas. It is not proof that a tradition has no such idea.'),
      h('thead', {}, h('tr', {}, h('td', {}), all.map((t) => h('th', { scope: 'col' }, link(hashFor('theme', t.id), t.name))))),
      h('tbody', {}, full().map((r) => h('tr', {}, h('th', { scope: 'row' }, traditionLink(r)), all.map((t) => {
        const v = t.versions.find((x) => x.traditionId === r.id);
        return v ? h('td', { class: 'yes' }, h('a', { href: hashFor('theme', t.id, { v: v.id }) }, v.title)) : emptyCell(t, r.id);
      })))))),
    all.map((t) => h('section', { class: 'agreebox' }, h('h2', {}, link(hashFor('theme', t.id), t.name)),
      h('div', { class: 'agree' }, h('div', {}, h('h3', {}, 'Where they agree'), h('p', {}, t.agree)), h('div', {}, h('h3', {}, 'Where they disagree'), h('p', {}, t.disagree))))));
}

// A cell without a story. If there is a note, the reader can open it in the cell.
function emptyCell(theme, traditionId) {
  const state = theme.coverage[traditionId];
  const note = theme.coverageNotes[traditionId];
  return h('td', { class: `s-${state}` }, note ? h('details', {}, h('summary', {}, STATE[state]), h('p', {}, note)) : STATE[state]);
}

// The large questions and daily life have the same form. Each answer about daily life also has its own sources.
async function questions(tab, wanted) {
  const all = await load(`${tab}.json`);
  const q = all.find((x) => x.id === wanted) ?? all[0];
  const answer = (t, a) => h('li', {}, traditionLink(db.traditions.get(t)), h('p', {}, a.text, a.s && cite(a.s)));
  return h('div', {},
    h('nav', { class: 'chips', 'aria-label': 'Questions' }, all.map((x) => h('a', { class: 'chip', href: hashFor('compare', null, { tab, q: x.id }), 'aria-current': x === q ? 'true' : null }, x.question))),
    h('h2', { class: 'question' }, q.question), h('p', {}, status(q.status), ' ', h('span', { class: 'muted' }, 'A tradition with more than one answer appears in more than one group.', tab === 'daily' && ' An answer without a source comes from general knowledge. Nobody checked it yet.')),
    gate(q.sensitivity, q.question, () => h('div', {},
      h('div', { class: 'groups' }, q.groups.map((g) => h('section', {}, h('h3', {}, g.label),
        h('ul', { class: 'plain' }, Object.entries(q.answers).filter(([, a]) => a.g.includes(g.id)).map(([t, a]) => answer(t, a)))))),
      h('div', { class: 'agree' }, h('div', {}, h('h3', {}, 'Where they agree'), h('p', {}, q.agree)), h('div', {}, h('h3', {}, 'Where they disagree'), h('p', {}, q.disagree))))));
}

const pairHref = (a, b) => hashFor('compare', null, { tab: 'pair', a, b });
const findPair = (pairs, a, b) => pairs.find((p) => (p.a === a && p.b === b) || (p.a === b && p.b === a));
const shares = (q, a, b) => q.answers[a].g.some((g) => q.answers[b].g.includes(g));

async function pair(idA, idB) {
  const [pairs, large, daily] = await Promise.all(['pairs.json', 'questions.json', 'daily.json'].map(load));
  const known = (id) => full().find((t) => t.id === id);
  const a = known(idA), b = known(idB) === a ? null : known(idB);
  const choose = (label, now, other, build) => h('label', { class: 'field' }, label, h('select', { onchange: (e) => { location.hash = build(e.target.value); } },
    h('option', { value: '' }, 'Select a tradition'), full().filter((t) => t !== other).map((t) => h('option', { value: t.id, selected: t === now }, t.name))));
  const controls = h('div', { class: 'row pairpick' },
    choose('First tradition', a, b, (id) => pairHref(id, b?.id)), h('span', { 'aria-hidden': 'true' }, 'and'), choose('Second tradition', b, a, (id) => pairHref(a?.id, id)));
  if (!a || !b) return h('div', {}, h('p', {}, 'Select two traditions, or start with one of these comparisons.'), controls, written(pairs), h('section', {}, grid(large)));

  const text = findPair(pairs, a.id, b.id);
  const details = await Promise.all([a, b].map((t) => load(`traditions/${t.id}.json`)));
  const links = db.links.filter((l) => { const e = ends(l); return e.includes(a) && e.includes(b); });
  const mine = (t) => new Map(versionsOf(t.id).map((v) => [v.themeId, v]));
  const [ofA, ofB] = [mine(a), mine(b)];
  const both = [...db.themes.values()].filter((t) => ofA.has(t.id) && ofB.has(t.id));
  const head = (first) => h('thead', {}, h('tr', {}, h('td', {}, first), h('th', { scope: 'col' }, traditionLink(a)), h('th', { scope: 'col' }, traditionLink(b))));
  const table = (list, tab, label) => h('div', { class: 'scroll', tabindex: '0', role: 'region', 'aria-label': label }, h('table', { class: 'compare pairs' }, head(''),
    h('tbody', {}, list.map((q) => {
      const same = shares(q, a.id, b.id);
      return h('tr', {}, h('th', { scope: 'row' }, link(hashFor('compare', null, { tab, q: q.id }), q.question), h('small', { class: same ? 'near' : 'far' }, same ? '≈ Same group of answers' : '≠ Different groups')), [a, b].map((t) => h('td', {}, q.answers[t.id].text)));
    }))));
  const near = large.filter((q) => shares(q, a.id, b.id)).length;

  return h('div', {}, controls,
    h('h2', { class: 'question' }, `${a.name} and ${b.name}`),
    text ? [h('p', { class: 'lead' }, text.title), gate(text.sensitivity, text.title, () => h('div', {},
      h('p', {}, status('source-checked')), h('p', {}, text.relation),
      h('div', { class: 'agree' }, h('div', {}, h('h3', {}, 'What they share'), h('ul', {}, text.same.map((x) => h('li', {}, x)))), h('div', {}, h('h3', {}, 'Where they differ'), h('ul', {}, text.different.map((x) => h('li', {}, x))))),
      h('p', { class: 'aside' }, h('b', {}, 'A frequent mistake. '), text.mistake), text.care && h('p', { class: 'aside' }, h('b', {}, 'Take care. '), text.care), cite(text.sourceIds)))]
      : h('p', {}, 'The atlas has no special text for these two yet. The tables below use the data of each tradition.'),
    h('section', {}, h('h2', {}, 'At a glance'), h('div', { class: 'two' }, [a, b].map((t, i) => h('div', {}, h('h3', {}, traditionLink(t)), h('p', { class: 'muted small' }, `${t.start.label} · ${t.region}`), h('p', {}, details[i].summary))))),
    h('section', {}, h('h2', {}, 'Large questions'), h('p', {}, status('draft'), ` Their answers are in the same group for ${near} of ${large.length} questions. A group is wide, so also read the text.`), table(large, 'questions', 'Large questions')),
    h('section', {}, h('h2', {}, 'Daily life'), h('p', {}, 'The ', link(hashFor('compare', null, { tab: 'daily' }), 'Daily life page'), ' shows the sources of each answer.'),
      table(daily.filter((q) => !q.sensitivity), 'daily', 'Daily life'),
      daily.filter((q) => q.sensitivity).map((q) => gate(q.sensitivity, q.question, () => table([q], 'daily', q.question)))),
    h('section', {}, h('h2', {}, 'Stories and practices that both have'),
      both.length ? h('div', { class: 'scroll', tabindex: '0', role: 'region', 'aria-label': 'Shared themes' }, h('table', { class: 'compare pairs' }, head(`${both.length} themes`), h('tbody', {}, both.map((t) => h('tr', {},
        h('th', { scope: 'row' }, link(hashFor('theme', t.id, { compare: `${ofA.get(t.id).id},${ofB.get(t.id).id}` }), t.name)), [ofA, ofB].map((m) => h('td', {}, link(hashFor('theme', t.id, { v: m.get(t.id).id }), m.get(t.id).title)))))))) : h('p', {}, 'We found no shared theme yet.')),
    h('section', {}, h('h2', {}, 'Known connections'), links.length ? h('ul', { class: 'plain' }, links.map((l) => linkRow(l))) : h('p', {}, 'The atlas has no direct connection between them. A similarity can come from the same human experience.')),
    h('section', {}, h('h2', {}, 'Other comparisons'), written(pairs)));
}

const written = (pairs) => h('ul', { class: 'cards' }, pairs.map((p) => h('li', {}, h('a', { class: 'card', href: pairHref(p.a, p.b) },
  h('small', {}, [p.a, p.b].map((t, i) => [i ? ' and ' : '', swatch(db.traditions.get(t)), db.traditions.get(t).name])), h('strong', {}, p.title)))));

// For each two traditions, the number of large questions with an answer in the same group.
function grid(large) {
  const families = [...db.families.keys()];
  const list = full().sort((x, y) => families.indexOf(x.family) - families.indexOf(y.family));
  const count = (x, y) => large.filter((q) => shares(q, x.id, y.id)).length;
  return [h('h2', {}, 'Who gives similar answers?'),
    h('p', {}, status('draft'), ` Each number counts the large questions, of ${large.length}, for which two traditions are in the same group of answers. A darker cell means more similar answers. The groups are our choice, so the number is only a first hint. Select a cell to compare the two.`),
    h('div', { class: 'scroll', tabindex: '0', role: 'region', 'aria-label': 'Number of similar answers' }, h('table', { class: 'heat' },
      h('thead', {}, h('tr', {}, h('td', {}), list.map((t) => h('th', { scope: 'col' }, h('span', {}, t.name.replace(/ religion$/, '')))))),
      h('tbody', {}, list.map((r) => h('tr', {}, h('th', { scope: 'row' }, traditionLink(r)), list.map((c) => {
        if (r === c) return h('td', { class: 'self' });
        const n = count(r, c);
        return h('td', {}, h('a', { href: pairHref(r.id, c.id), class: n > large.length / 2 ? 'dark' : null, style: `--n:${Math.round((n / large.length) * 100)}%`, 'aria-label': `${r.name} and ${c.name}: ${n} of ${large.length}`, title: `${r.name} and ${c.name}: ${n} of ${large.length}` }, String(n)));
      })))))),
  ];
}
