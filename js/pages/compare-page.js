// Two tabs with equal importance: shared themes, and large questions.
import { h, hashFor, link } from '../util.js';
import { db, load, STATE } from '../data.js';
import { status, traditionLink } from '../ui.js';

export async function comparePage(view, params) {
  const tab = params.get('tab') === 'questions' ? 'questions' : 'themes';
  const tabs = h('nav', { class: 'tabs', 'aria-label': 'Type of comparison' }, [['themes', 'Shared themes'], ['questions', 'Large questions']].map(([id, name]) =>
    h('a', { href: hashFor('compare', null, { tab: id }), 'aria-current': id === tab ? 'page' : null }, name)));
  const body = tab === 'themes' ? themes(params.get('group')) : await questions(params.get('q'));
  view.replaceChildren(h('article', { class: 'page wide' }, h('h1', {}, 'Compare'),
    h('p', { class: 'lead' }, 'Religions agree on much of their ethics. They disagree about large questions. This page gives both the same space.'), tabs, body));
  return 'Compare';
}

function themes(wanted) {
  const groups = db.index.themeGroups;
  const group = groups.find((g) => g.id === wanted) ?? groups[0];
  const all = group.themes.map((id) => db.themes.get(id));
  const rows = db.index.traditions.filter((t) => t.tier === 1);
  return h('div', {},
    h('nav', { class: 'chips', 'aria-label': 'Groups of themes' }, groups.map((g) => h('a', { class: 'chip', href: hashFor('compare', null, { group: g.id }), 'aria-current': g === group ? 'true' : null }, g.name))),
    h('div', { class: 'scroll', tabindex: '0', role: 'region', 'aria-label': 'Themes and traditions' }, h('table', { class: 'matrix' },
      h('caption', {}, 'Select a cell to read the story, or the reason for “Partial” and “Not found”. “Not researched” means that the atlas has no checked answer yet.'),
      h('thead', {}, h('tr', {}, h('td', {}), all.map((t) => h('th', { scope: 'col' }, link(hashFor('theme', t.id), t.name))))),
      h('tbody', {}, rows.map((r) => h('tr', {}, h('th', { scope: 'row' }, traditionLink(r)), all.map((t) => {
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

async function questions(wanted) {
  const all = await load('questions.json');
  const q = all.find((x) => x.id === wanted) ?? all[0];
  return h('div', {},
    h('nav', { class: 'chips', 'aria-label': 'Questions' }, all.map((x) => h('a', { class: 'chip', href: hashFor('compare', null, { tab: 'questions', q: x.id }), 'aria-current': x === q ? 'true' : null }, x.question))),
    h('h2', { class: 'question' }, q.question), h('p', {}, status(q.status), ' ', h('span', { class: 'muted' }, 'A tradition with more than one answer appears in more than one group.')),
    h('div', { class: 'groups' }, q.groups.map((g) => h('section', {}, h('h3', {}, g.label),
      h('ul', { class: 'plain' }, Object.entries(q.answers).filter(([, a]) => a.g.includes(g.id)).map(([t, a]) => h('li', {}, traditionLink(db.traditions.get(t)), h('p', {}, a.text))))))),
    h('div', { class: 'agree' }, h('div', {}, h('h3', {}, 'Where they agree'), h('p', {}, q.agree)), h('div', {}, h('h3', {}, 'Where they disagree'), h('p', {}, q.disagree))));
}
