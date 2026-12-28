// The Learn section: a start page, six collections, and a quiz.
// The address #/learn/words?at=karma opens a collection at one entry.
import { h, fill, hashFor, link, announce } from '../util.js';
import { db, load, versionsOf } from '../data.js';
import { cite, gate, swatch, traditionLink, passage } from '../ui.js';
import { pathCards } from './other-pages.js';

const SECTIONS = [
  { id: 'claims', name: 'Is it true?', noun: 'claims', text: 'Popular claims about religions, and what the sources say. Decide first, and then look at the answer.' },
  { id: 'words', name: 'Words', noun: 'words', text: 'Karma, sin, prophet, soul: the same word can mean different things in two religions.' },
  { id: 'figures', name: 'Shared figures', noun: 'figures', text: 'Abraham, Jesus, Krishna, and others. More than one religion tells their story.' },
  { id: 'teachers', name: 'Founders and teachers', noun: 'teachers', text: 'How did they start, what changed them, and what did they see as the main problem?' },
  { id: 'feasts', name: 'Calendar of feasts', noun: 'feasts', text: 'When do people celebrate, and why? Many feasts share a season or an idea.' },
  { id: 'theories', name: 'Why are religions similar?', noun: 'theories', text: 'The main theories of scholars, each with its strong and its weak side.' }
];

const RULES = [
  ['Compare the best with the best', 'Do not compare the ideals of one religion with the bad actions of another.'],
  ['Look at the place of a thing', 'Jesus and Muhammad are both central. But for Christians, the word of God is a person, and for Muslims it is a book.'],
  ['A similarity is not a proof', 'Two stories can be similar because of contact, a common source, or the same human need.'],
  ['No religion speaks with one voice', 'Ask always: which group, which place, and which century?'],
  ['Listen to believers and to historians', 'They often answer different questions. The atlas shows both accounts.'],
  ['Let the difference stand', 'Do not make all religions the same. A true difference can teach you more than a quick agreement.']
];

const place = (id) => `at-${id}`;
const heading = (title, lead) => [h('p', { class: 'crumb' }, link('#/learn', 'Learn')), h('h1', {}, title), h('p', { class: 'lead' }, lead)];
const more = (x) => x.go && h('p', {}, link(x.go, 'See it in the atlas'));
const tradition = (id) => traditionLink(db.traditions.get(id));
const views = (all) => h('dl', { class: 'answers views' }, Object.entries(all).map(([t, text]) => h('div', {}, h('dt', {}, tradition(t)), h('dd', {}, text))));

export async function learnPage(view, id, params) {
  const at = params.get('at');
  if (!id) return hub(view);
  if (id === 'quiz') return quiz(view);
  const section = SECTIONS.find((s) => s.id === id);
  if (!section) return false;
  const items = await load(`learn/${id}.json`);
  const known = items.some((x) => x.id === at) ? at : null;
  view.replaceChildren(h('article', { class: `page${id === 'teachers' ? ' wide' : ''}` }, heading(section.name, section.text), { claims, words, figures, teachers, feasts, theories }[id](items, known),
    h('nav', { class: 'chips others', 'aria-label': 'Other parts of Learn' }, SECTIONS.filter((s) => s !== section).map((s) => h('a', { class: 'chip', href: hashFor('learn', s.id) }, s.name)), h('a', { class: 'chip', href: '#/learn/quiz' }, 'Who says this?'))));
  return { title: section.name, at: known && place(known) };
}

async function hub(view) {
  const counts = await Promise.all(SECTIONS.map(async (s) => (await load(`learn/${s.id}.json`)).length));
  const quotes = quotations().length;
  view.replaceChildren(h('article', { class: 'page' }, h('h1', {}, 'Learn'),
    h('p', { class: 'lead' }, 'You do not have to know anything before you start. Take a path, test a claim, or put two religions next to each other.'),
    h('section', {}, h('h2', {}, 'Good places to start'), h('ul', { class: 'cards' },
      SECTIONS.map((s, i) => h('li', {}, h('a', { class: 'card', href: hashFor('learn', s.id) }, h('strong', {}, s.name), h('span', {}, s.text), h('small', {}, `${counts[i]} ${s.noun}`)))),
      h('li', {}, h('a', { class: 'card', href: '#/learn/quiz' }, h('strong', {}, 'Who says this?'), h('span', {}, 'Read a quotation and guess its tradition. It is often difficult, and this is the point.'), h('small', {}, `${quotes} quotations`))),
      h('li', {}, h('a', { class: 'card', href: hashFor('compare', null, { tab: 'pair' }) }, h('strong', {}, 'Two religions side by side'), h('span', {}, 'Select any two traditions. See what they share, where they differ, and what people often get wrong.'), h('small', {}, 'Compare'))))),
    h('section', {}, h('h2', {}, 'How to compare in a fair way'), h('ol', { class: 'rules' }, RULES.map(([title, text]) => h('li', {}, h('strong', {}, title), h('p', {}, text))))),
    h('section', { id: 'paths' }, h('h2', {}, 'Guided paths'), h('p', {}, 'A path takes you through the atlas in a few steps. You can stop at any time and continue later.'), await pathCards())));
  return 'Learn';
}

// Groups a list, and shows only the groups that have entries.
const grouped = (items, key, names, draw) => Object.entries(names).map(([id, name]) => {
  const list = items.filter((x) => x[key] === id);
  return list.length > 0 && h('section', {}, h('h2', {}, name), draw(list));
});

const VERDICT = { false: 'Not true', half: 'Partly true', misleading: 'Misleading', disputed: 'Scholars disagree' };

function claims(items, at) {
  const names = { big: 'Large claims about all religions', bible: 'The Bible and Christianity', feasts: 'Feasts', copies: 'Who copied from whom?', asia: 'Religions of Asia', islam: 'Islam', small: 'Smaller and older traditions', science: 'Religion and science' };
  return grouped(items, 'group', names, (list) => list.map((c) => h('details', { class: 'claimbox', id: place(c.id), open: c.id === at },
    h('summary', {}, `“${c.claim.replace(/\.$/, '')}”`),
    gate(c.sensitivity, c.claim, () => h('div', {},
      h('p', {}, h('b', { class: `verdict v-${c.verdict}` }, VERDICT[c.verdict])),
      h('p', {}, c.text),
      c.quote && quote(c.quote),
      c.why && h('p', {}, h('b', {}, 'Where does the claim come from? '), c.why),
      more(c), cite(c.sourceIds))))));
}

function quote([text, locator, sourceId]) {
  const s = db.sources.get(sourceId);
  return passage({ text, locator, sourceId, translation: s.translation ?? s.title });
}

const jump = (items, name) => h('nav', { class: 'chips', 'aria-label': 'Entries' }, items.map((x) => h('a', { class: 'chip', href: `${location.hash.split('?')[0]}?at=${x.id}` }, name(x))));

function words(items) {
  return [jump(items, (w) => w.word), grouped(items, 'kind', { shared: 'One word, different meanings', basic: 'Words that scholars use' }, (list) => list.map((w) => h('section', { class: 'entry', id: place(w.id) },
    h('h3', {}, w.word), h('p', {}, w.text), w.views && views(w.views), more(w), cite(w.sourceIds))))];
}

function figures(items) {
  return [jump(items, (f) => f.name), items.map((f) => h('section', { class: 'entry', id: place(f.id) },
    h('h2', {}, f.name), h('p', {}, f.text), views(f.views),
    h('div', { class: 'agree' }, h('div', {}, h('h3', {}, 'The same'), h('p', {}, f.same)), h('div', {}, h('h3', {}, 'The question between them'), h('p', {}, f.different))),
    more(f), cite(f.sourceIds)))];
}

const ASPECTS = [['start', 'The start'], ['turn', 'The turning point'], ['problem', 'The main problem'], ['message', 'The message'], ['end', 'The end'], ['after', 'Afterwards']];

function teachers(items) {
  return [
    h('p', {}, 'Read one row to learn about one person. Read one column to compare all of them. Tradition and history are often mixed in these lives.'),
    h('div', { class: 'scroll', tabindex: '0', role: 'region', 'aria-label': 'Founders and teachers' }, h('table', { class: 'matrix people' },
      h('thead', {}, h('tr', {}, h('td', {}), ASPECTS.map(([, name]) => h('th', { scope: 'col' }, name)))),
      h('tbody', {}, items.map((t) => h('tr', { id: place(t.id) }, h('th', { scope: 'row' }, h('b', {}, t.name), h('div', {}, tradition(t.traditionId)), h('small', {}, t.when), cite(t.sourceIds)), ASPECTS.map(([k]) => h('td', {}, t[k]))))))),
    h('section', { class: 'agree' }, h('div', {}, h('h2', {}, 'A common pattern'), h('p', {}, 'Many leave their old home or role, meet something that changes them, and return with a message. Most of them meet resistance.')),
      h('div', {}, h('h2', {}, 'The important difference'), h('p', {}, 'Each one names a different problem: slavery, sin, suffering, many gods, or disorder. The answer follows from the problem.')))
  ];
}

const KINDS = { year: 'The new year', light: 'Light in the dark', spring: 'Spring', turn: 'The turn of the year', harvest: 'Harvest and thanks', freedom: 'Freedom and rescue', victory: 'The victory of good', birth: 'Birth of a holy person', 'holy-word': 'The holy word', dead: 'The dead', memory: 'Memory of a death or a loss' };
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function feasts(items) {
  const now = new Date().getMonth() + 1;
  const soon = items.filter((f) => f.months.includes(now));
  return [
    h('p', {}, 'The feasts are in groups by their main idea. The small boxes show the months, from January to December. Feasts of a pure moon calendar move through all seasons.'),
    soon.length > 0 && h('p', {}, h('b', {}, `In ${MONTHS[now - 1]}: `), soon.map((f, i) => [i ? ', ' : '', link(hashFor('learn', 'feasts', { at: f.id }), f.name)]), '.'),
    grouped(items, 'kind', KINDS, (list) => h('ul', { class: 'plain' }, list.map((f) => h('li', { class: 'feast', id: place(f.id) },
      h('div', {}, h('h3', {}, f.name), tradition(f.traditionId), h('span', { class: 'months', role: 'img', 'aria-label': f.months.length ? f.months.map((m) => MONTHS[m - 1]).join(', ') : 'Moves through all seasons' },
        MONTHS.map((_, i) => h('i', { class: f.months.includes(i + 1) ? 'on' : f.months.length ? '' : 'any' }))), h('small', {}, f.when)),
      h('div', {}, h('p', {}, f.text), more(f), cite(f.sourceIds))))))
  ];
}

function theories(items) {
  const names = { history: 'Because of history', mind: 'Because of the human mind', society: 'Because of life together', holy: 'Because of a common truth', warning: 'Warnings, and ideas that specialists reject' };
  return [h('p', {}, 'No single theory explains everything. For each similarity, more than one of them can be true.'), grouped(items, 'group', names, (list) => list.map((t) => h('section', { class: 'entry', id: place(t.id) },
    h('h3', {}, t.name), h('p', { class: 'muted small' }, [t.who, t.when].filter(Boolean).join(' · ')), h('p', {}, t.idea),
    h('div', { class: 'two' }, h('div', {}, h('h4', {}, 'Strong side'), h('p', {}, t.strong)), h('div', {}, h('h4', {}, 'Weak side'), h('p', {}, t.weak))),
    more(t), cite(t.sourceIds))))];
}

// All quotations of the 17 full traditions that do not need a warning and that are not too long.
function quotations() {
  return db.index.traditions.filter((t) => t.tier === 1).flatMap((t) => versionsOf(t.id)
    .filter((v) => !v.sensitivity && !db.themes.get(v.themeId).sensitivity)
    .flatMap((v) => v.passages.filter((p) => p.text.length <= 320).map((p) => ({ p, v, t }))));
}

const shuffle = (list) => list.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(([, x]) => x);

function quiz(view) {
  const all = shuffle(quotations());
  const tier1 = db.index.traditions.filter((t) => t.tier === 1);
  let n = 0, right = 0;
  const box = h('div', { class: 'quiz' });
  const next = (focus) => {
    const { p, v, t } = all[n % all.length];
    n++;
    const score = h('p', { class: 'muted', role: 'status' }, n > 1 ? `${right} of ${n - 1} correct` : 'Select the tradition of this text.');
    const answer = h('div', {});
    const options = shuffle([t, ...shuffle(tier1.filter((x) => x !== t)).slice(0, 3)]).map((o) => h('button', { class: 'btn', type: 'button', onclick: (e) => {
      const ok = o === t;
      if (ok) right++;
      for (const b of buttons.children) { b.disabled = true; if (b.dataset.id === t.id) b.classList.add('correct'); }
      if (!ok) e.currentTarget.classList.add('wrong');
      score.textContent = `${right} of ${n} correct`;
      announce(ok ? 'Correct' : `Not correct. The answer is ${t.name}.`);
      const go = h('button', { class: 'btn primary', type: 'button', onclick: () => next(true) }, 'Next quotation');
      fill(answer, h('p', {}, h('b', {}, ok ? 'Correct. ' : 'Not correct. '), traditionLink(t), `. ${p.locator}.`),
        h('p', {}, 'From the theme ', link(hashFor('theme', v.themeId, { v: v.id }), db.themes.get(v.themeId).name), `: ${v.title}.`), h('p', { class: 'muted small' }, p.translation, '.'), go);
      go.focus();
    }, 'data-id': o.id }, swatch(o), o.name));
    const buttons = h('div', { class: 'row' }, options);
    fill(box, h('blockquote', { tabindex: '-1' }, p.text), buttons, answer, score);
    if (focus) box.firstChild.focus();
  };
  next(false);
  view.replaceChildren(h('article', { class: 'page' }, heading('Who says this?', 'Here is a sentence from an old text. Which tradition does it come from?'), box,
    h('p', { class: 'muted' }, 'The names in a text sometimes give the answer. But look at the texts without names: many ideas have more than one home. The atlas does not save your result.')));
  return 'Who says this?';
}

// The search page uses this list.
export async function learnEntries() {
  const lists = await Promise.all(SECTIONS.map((s) => load(`learn/${s.id}.json`)));
  return SECTIONS.flatMap((s, i) => lists[i].map((x) => ({
    type: s.name, title: x.claim ?? x.word ?? x.name, href: hashFor('learn', s.id, { at: x.id }), sens: x.sensitivity,
    text: x.text ?? x.idea ?? `${x.start} ${x.message}`, extra: Object.values(x.views ?? {}).join(' ') })));
}
