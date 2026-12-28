// Guided paths, one connection, search, and About.
import { h, hashFor, link, announce } from '../util.js';
import { db, load, CAUSE, CONFIDENCE, LINEAGE, STATE } from '../data.js';
import { linkTitle, linkBody, saveButton, noteBox, swatch, cite, status } from '../ui.js';
import * as store from '../store.js';
import { learnEntries } from './learn-page.js';

export function linkPage(view, id) {
  const l = db.linkById.get(id);
  if (!l) return false;
  view.replaceChildren(h('article', { class: 'page' },
    h('p', { class: 'crumb' }, link(hashFor('river', null, { link: id, theme: l.themeId }), 'Show on the river'), l.themeId && [' · ', link(hashFor('theme', l.themeId), db.themes.get(l.themeId).name)]),
    h('h1', {}, linkTitle(l)), h('p', { class: 'row' }, saveButton(`link:${id}`)), linkBody(l), noteBox(`link:${id}`)));
  return linkTitle(l);
}

export async function pathCards() {
  const paths = await load('paths.json');
  const now = store.read().path;
  return h('ul', { class: 'cards' }, paths.map((p) => {
    const here = now?.id === p.id;
    return h('li', {}, h('div', { class: 'card' }, h('strong', {}, p.title), h('span', {}, p.summary), h('small', {}, `${p.steps.length} steps`),
      h('span', { class: 'row' }, here && h('button', { class: 'btn primary', onclick: () => goStep(p, now.step) }, `Continue at step ${now.step + 1}`), h('button', { class: here ? 'btn' : 'btn primary', onclick: () => goStep(p, 0) }, here ? 'Start again' : 'Start'))));
  }));
}

export async function pathsPage(view) {
  view.replaceChildren(h('article', { class: 'page' }, h('p', { class: 'crumb' }, link('#/learn', 'Learn')), h('h1', {}, 'Guided paths'),
    h('p', { class: 'lead' }, 'A path takes you through the atlas in a few steps. You can stop at any time and continue later.'), await pathCards()));
  return 'Guided paths';
}

let active = false;
function goStep(path, step) {
  active = true;
  store.change((d) => { d.path = { id: path.id, step }; });
  drawPathbar();
  if (location.hash === path.steps[step].go) dispatchEvent(new HashChangeEvent('hashchange'));
  else location.hash = path.steps[step].go;
  announce(`${path.steps[step].title}. ${path.steps[step].text}`);
}

export async function drawPathbar() {
  const bar = document.getElementById('pathbar');
  const state = store.read().path;
  const paths = active && state ? await load('paths.json') : null;
  const path = paths?.find((p) => p.id === state.id);
  const step = path?.steps[state.step];
  bar.hidden = !step;
  document.body.classList.toggle('on-path', !!step);
  if (!step) return;
  const last = state.step === path.steps.length - 1;
  bar.replaceChildren(h('section', { 'aria-label': `Guided path: ${path.title}` },
    h('div', { class: 'pathtext' }, h('small', {}, `${path.title} · step ${state.step + 1} of ${path.steps.length}`), h('strong', {}, step.title), h('p', {}, step.text)),
    h('div', { class: 'row' },
      h('button', { class: 'btn', disabled: state.step === 0, onclick: () => goStep(path, state.step - 1) }, 'Back'),
      h('button', { class: 'btn', onclick: () => goStep(path, state.step), title: 'Go back to the page of this step' }, 'Show this step'),
      last ? h('button', { class: 'btn primary', onclick: () => { active = false; store.change((d) => { d.path = null; }); drawPathbar(); location.hash = '#/paths'; } }, 'Finish')
        : h('button', { class: 'btn primary', onclick: () => goStep(path, state.step + 1) }, 'Next'),
      h('button', { class: 'textbtn', onclick: () => { active = false; drawPathbar(); } }, 'Leave the path'))));
}

const plain = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').replace(/[’‘']/g, '').toLowerCase();

export async function searchPage(view, q) {
  const words = plain(q).split(/\s+/).filter(Boolean);
  const questions = await load('questions.json');
  const items = [];
  const push = (type, title, href, text, sens, extra = '') => items.push({ type, title, href, text, sens, all: plain(`${title} ${text} ${extra}`), head: plain(`${title} ${extra}`) });
  const tier1 = db.index.traditions.filter((t) => t.tier === 1);
  const details = new Map(await Promise.all(tier1.map(async (t) => [t.id, await load(`traditions/${t.id}.json`).catch(() => null)])));
  for (const t of db.index.traditions) {
    const d = details.get(t.id);
    push('Tradition', t.name, hashFor('tradition', t.id), d?.summary ?? t.summary ?? '', t.sensitivity, [...t.otherNames, t.region].join(' '));
    for (const b of d?.branches ?? []) push('Branch', b.name, hashFor('tradition', t.id), b.text, null, t.name);
    for (const e of d?.events ?? []) push('Event', e.label, hashFor('tradition', t.id), e.text, null, t.name);
    for (const x of d?.texts ?? []) push('Text', x, hashFor('tradition', t.id), `A text of ${t.name}.`);
  }
  for (const th of db.themes.values()) {
    push('Theme', th.name, hashFor('theme', th.id), th.summary, th.sensitivity);
    for (const v of th.versions) push('Story', v.title, hashFor('theme', th.id, { v: v.id }), v.retelling, v.sensitivity, `${db.traditions.get(v.traditionId).name} ${v.passages.map((p) => p.locator).join(' ')}`);
  }
  for (const b of (await load('bible.json')).books) {
    const slug = `book-${b.book.toLowerCase().replace(/\W+/g, '-')}`;
    for (const s of b.stories) push('Bible passage', s.name, hashFor('bible', slug), `${b.book === 'Letters' ? '' : `${b.book} `}${s.ref}. ${s.text ?? ''}`);
  }
  for (const x of questions) push('Question', x.question, hashFor('compare', null, { tab: 'questions', q: x.id }), `${x.agree} ${x.disagree}`);
  for (const x of await load('daily.json')) push('Daily life', x.question, hashFor('compare', null, { tab: 'daily', q: x.id }), `${x.agree} ${x.disagree}`, x.sensitivity, `${x.id} ${Object.values(x.answers).map((a) => a.text).join(' ')}`);
  for (const p of await load('pairs.json')) {
    const names = [p.a, p.b].map((t) => db.traditions.get(t).name).join(' and ');
    push('Comparison', `${names}: ${p.title}`, hashFor('compare', null, { tab: 'pair', a: p.a, b: p.b }), p.relation, p.sensitivity, [...p.same, ...p.different].join(' '));
  }
  for (const x of await learnEntries()) push(x.type, x.title, x.href, x.text, x.sens, x.extra);
  const hits = words.length ? items.filter((i) => words.every((w) => i.all.includes(w)))
    .map((i) => ({ ...i, score: words.reduce((n, w) => n + (i.head.startsWith(w) ? 3 : i.head.includes(w) ? 2 : 0), 0) }))
    .sort((a, b) => b.score - a.score).slice(0, 60) : [];
  const short = (t) => (t.length > 170 ? `${t.slice(0, t.lastIndexOf(' ', 170))}…` : t);
  view.replaceChildren(h('article', { class: 'page' }, h('h1', {}, 'Search'),
    h('p', { class: 'muted', role: 'status' }, words.length ? `${hits.length === 60 ? 'The first 60' : hits.length} results for “${q}”` : 'Write a word in the search field.'),
    hits.length === 0 && words.length > 0 && h('p', {}, 'Try a shorter word or a different spelling. You can also look at the ', link('#/themes', 'themes'), '.'),
    h('ul', { class: 'plain results' }, hits.map((i) => h('li', {}, h('a', { href: i.href }, i.title), h('span', { class: 'muted' }, ` ${i.type}`), h('p', {}, i.sens ? 'Content warning: open the page to read the reason.' : short(i.text)))))));
  return 'Search';
}

export function aboutPage(view) {
  const def = (obj) => h('dl', { class: 'answers' }, Object.values(obj).map((c) => h('div', {}, h('dt', {}, c.name), h('dd', {}, c.text))));
  const all = [...db.versions.values(), ...db.links];
  const checked = all.filter((x) => x.status !== 'draft').length;
  const deep = db.index.deepEvents[0];
  view.replaceChildren(h('article', { class: 'page' }, h('h1', {}, 'About the atlas'),
    h('p', { class: 'lead' }, 'The atlas helps you explore how religions started, what they share, and where they differ. It does not say which religion is true.'),
    h('section', {}, h('h2', {}, 'How a similarity is explained'), h('p', {}, 'Two stories can be similar for different reasons. A similarity alone is not proof of contact. For this reason, each connection has a cause and a level of evidence.'), h('h3', {}, 'Causes'), def(CAUSE), h('h3', {}, 'Levels of evidence'), def(CONFIDENCE), h('h3', {}, 'Historical relations'), def(LINEAGE),
      h('p', {}, 'The atlas does not use theories about lost civilizations or ancient visitors as explanations, because specialists reject them.')),
    h('section', {}, h('h2', {}, 'Two accounts'), h('p', {}, 'Believers and historians often answer different questions. The page of each large tradition shows both accounts, side by side. The position on the river uses the dates of historians. This is a choice for the drawing, not a judgment about faith.')),
    h('section', {}, h('h2', {}, 'How to read the river'),
      h('ul', {}, h('li', {}, 'The width of a stream shows its geographic reach in three steps. It does not show the number of followers, because old numbers are not reliable.'), h('li', {}, 'A striped part with a broken edge means that the start is not certain. The tradition probably started somewhere in this part. A long striped part means a large uncertainty.'), h('li', {}, 'A start that grows from thin to wide means that the tradition grew step by step.'), h('li', {}, 'Three dots and a question mark mean that there are older roots without a known date. Their length has no scale.'), h('li', {}, 'If you select a theme, a bar through each story shows its possible time. The dot is only the middle of the bar.'), h('li', {}, 'The limits of these parts are estimates. Some of them are not checked with a source yet.'), h('li', {}, 'A dashed line shows a modern revival or a mixed form.'), h('li', {}, 'The line with sharp corners on the left shows a change of scale. Older evidence stands before it.')),
      h('p', {}, h('strong', {}, `${deep.label}. `), deep.text, ' ', cite(deep.sourceIds)),
      h('p', {}, 'The border of a “religion” is often not clear. Many people in history belonged to several traditions at the same time.')),
    h('section', {}, h('h2', {}, 'Sources and the use of AI'),
      h('p', {}, 'An AI (Claude) wrote the text of this atlas. For entries with the label “Source-checked”, the AI opened the listed sources and compared the claims with them. A program compared each quotation from a source text, word by word. No expert and no member of the traditions has reviewed the content yet.'),
      h('p', {}, `Now, ${checked} of ${all.length} stories and connections are source-checked. Other parts have the label “Unchecked draft”. They come from general knowledge and can contain errors.`),
      h('p', {}, status('draft'), ' ', status('source-checked'), ' ', status('reviewed')),
      h('p', {}, 'For most of the shorter themes, the check covered the main claims and all quotations, not each small detail. Many dates in these themes have the label “Date not checked”.'),
      h('p', {}, 'The ', link('#/bible', 'list of Bible stories'), ' contains passages with a known parallel. It does not contain the full Bible.'),
      h('p', {}, 'Many sources are reference articles such as Wikipedia. They are good for an overview, but a specialist book is better for a disputed question. Old translations are free to use, but modern scholars sometimes translate differently.'),
      h('p', {}, 'In tables, “', STATE.partial, '” means that a tradition has something related, but not the same thing. “', STATE.absent, '” has two meanings, and the note tells you which one. Either the tradition gives a different answer, or we searched our sources and found nothing. A search that finds nothing is not proof.'),
      h('p', {}, 'The section ', link('#/learn', 'Learn'), ' explains words, common claims, shared figures, teachers, feasts, and theories. All entries there have a source that the AI opened. In “Daily life”, an answer with the label “No source yet” comes from general knowledge.'),
      h('p', {}, 'The texts about two religions and the number table on the ', link('#/compare?tab=pair', 'Compare page'), ' are simple. The numbers count shared groups of answers in this atlas. They do not measure how near two religions are.')),
    h('section', {}, h('h2', {}, 'Sensitive content'), h('p', {}, 'The atlas does not leave out sensitive content. It shows a warning first, with the reason. You decide.')),
    h('section', {}, h('h2', {}, 'A point of comparison'), h('p', {}, h('strong', {}, `${db.index.comparison.name}. `), db.index.comparison.text)),
    h('section', {}, h('h2', {}, 'Your data'), h('p', {}, 'Notes, answers, saved items, and your choice of light or dark mode stay in your browser. The site has no accounts and no tracking.')),
    h('section', {}, h('h2', {}, 'Licenses'), h('p', {}, 'The drawing uses D3 (ISC license). The fonts are EB Garamond, Alegreya Sans, and IM Fell English SC (SIL Open Font License). Each image names its author and license.'))));
  return 'About';
}
