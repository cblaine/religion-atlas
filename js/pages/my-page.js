// My Atlas: the belief map, saved items, notes, reflections, export, and import.
import { h, fill, hashFor, link } from '../util.js';
import { db, load } from '../data.js';
import { entry, status, traditionLink } from '../ui.js';
import * as store from '../store.js';

const ANSWERS = { agree: 'I agree', unsure: 'I am not sure', disagree: 'I disagree', explore: 'I want to explore this' };

export async function myPage(view) {
  const beliefs = await load('beliefs.json');
  const map = h('div', {});
  const lists = h('div', {});

  function drawMap() {
    const mine = store.read().beliefs;
    const answered = beliefs.filter((b) => mine[b.id]);
    const people = (obj) => h('ul', { class: 'plain' }, Object.entries(obj).map(([t, text]) => h('li', {}, traditionLink(db.traditions.get(t)), h('p', {}, text))));
    fill(map, h('h3', {}, 'Your map of ideas'),
      answered.length === 0 ? h('p', { class: 'muted' }, 'Answer a statement, and its map appears here.')
        : answered.map((b) => h('section', { class: 'idea' },
          h('h4', {}, b.text), h('p', { class: 'muted' }, `Your answer: ${ANSWERS[mine[b.id]]}. `,
            b.theme ? link(hashFor('theme', b.theme), 'Read more') : link(hashFor('compare', null, { tab: 'questions', q: b.question }), 'Read more')),
          h('div', { class: 'agree' }, h('div', {}, h('h5', {}, 'Traditions that teach this'), people(b.teach)), h('div', {}, h('h5', {}, 'Traditions that differ'), people(b.differ))),
          h('p', { class: 'aside' }, b.note))));
  }

  const statement = (b) => h('fieldset', { class: 'statement' }, h('legend', {}, b.text),
    Object.entries(ANSWERS).map(([k, name]) => h('label', {}, h('input', { type: 'radio', name: `b-${b.id}`, value: k, checked: store.read().beliefs[b.id] === k, onchange: () => { store.change((d) => { d.beliefs[b.id] = k; }); drawMap(); } }), ` ${name}`)),
    h('button', { class: 'textbtn', onclick: (e) => { store.change((d) => { delete d.beliefs[b.id]; }); e.target.closest('fieldset').querySelectorAll('input').forEach((i) => { i.checked = false; }); drawMap(); } }, 'Delete my answer'));

  function drawLists() {
    const d = store.read();
    const saved = Object.keys(d.saved).map((k) => [k, entry(k)]).filter(([, e]) => e);
    const types = [...new Set(saved.map(([, e]) => e.type))];
    const ul = h('ul', { class: 'plain' });
    const show = (type) => ul.replaceChildren(...saved.filter(([, e]) => !type || e.type === type).map(([k, e]) => h('li', {}, link(e.href, e.title), h('span', { class: 'muted' }, ` ${e.type} `), h('button', { class: 'textbtn', onclick: () => { store.change((x) => { delete x.saved[k]; }); drawLists(); } }, 'Remove'))));
    show('');
    const notes = Object.entries(d.notes).map(([k, text]) => [entry(k), text]).filter(([e]) => e);
    const refl = Object.entries(d.reflections).map(([k, text]) => { const [t, i] = k.split(':'); const th = db.themes.get(t); return th?.reflection[i] ? [th, th.reflection[i], text] : null; }).filter(Boolean);
    lists.replaceChildren(
      h('section', {}, h('h2', {}, `Saved items (${saved.length})`), types.length > 1 && h('label', { class: 'field' }, h('span', {}, 'Type'), h('select', { onchange: (e) => show(e.target.value) }, h('option', { value: '' }, 'All types'), types.map((t) => h('option', { value: t }, t)))), saved.length ? ul : h('p', { class: 'muted' }, 'Use the “Save” button on any page.')),
      h('section', {}, h('h2', {}, `Notes (${notes.length})`), notes.length ? notes.map(([e, text]) => h('div', { class: 'claim' }, link(e.href, e.title), h('p', { class: 'pre' }, text))) : h('p', { class: 'muted' }, 'Each page has a place for your note at the end.')),
      h('section', {}, h('h2', {}, `Reflections (${refl.length})`), refl.length ? refl.map(([th, q, text]) => h('div', { class: 'claim' }, h('strong', {}, q), ' ', link(hashFor('theme', th.id, { at: 'reflection' }), th.name), h('p', { class: 'pre' }, text))) : h('p', { class: 'muted' }, 'Each theme page ends with questions for you.')));
  }

  const message = h('p', { role: 'status' });
  const choice = h('div', {});
  const download = () => {
    const url = URL.createObjectURL(new Blob([store.exportData()], { type: 'application/json' }));
    h('a', { href: url, download: `religion-atlas-${new Date().toISOString().slice(0, 10)}.json` }).click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    message.textContent = 'The export file is ready in your downloads.';
  };
  const upload = h('input', { type: 'file', accept: '.json,application/json', id: 'import', onchange: async () => {
    const file = upload.files[0];
    if (!file) return;
    try {
      if (file.size > 5e6) throw new Error('This file is too large.');
      const data = store.parseImport(await file.text());
      const run = (mode) => () => { const ok = store.applyImport(data, mode); choice.replaceChildren(); refresh(); message.textContent = ok ? 'The import is complete.' : 'The browser did not save the data.'; };
      const count = ['notes', 'saved', 'reflections', 'beliefs'].reduce((n, g) => n + Object.keys(data[g]).length, 0);
      message.textContent = `The file contains ${count} items.`;
      choice.replaceChildren(h('p', { class: 'row' }, h('button', { class: 'btn primary', onclick: run('combine') }, 'Combine with my data'), h('button', { class: 'btn', onclick: run('replace') }, 'Replace my data'), h('button', { class: 'btn', onclick: () => { choice.replaceChildren(); message.textContent = 'Nothing changed.'; } }, 'Cancel')));
    } catch (err) { choice.replaceChildren(); message.textContent = err.message; }
    upload.value = '';
  } });
  const types = () => Object.keys(store.read().alwaysShow);
  const danger = h('div', {});
  const askClear = () => danger.replaceChildren(h('p', {}, 'This deletes all notes, saved items, reflections, answers, and settings in this browser. You cannot undo it.'), h('p', { class: 'row' },
    h('button', { class: 'btn', onclick: () => { store.clearAll(); danger.replaceChildren(); refresh(); message.textContent = 'All personal data is deleted.'; } }, 'Delete all'), h('button', { class: 'btn', onclick: () => danger.replaceChildren(h('button', { class: 'textbtn', onclick: askClear }, 'Delete all my data')) }, 'Keep my data')));

  function refresh() { statements.replaceChildren(...beliefs.map(statement)); drawMap(); drawLists(); }
  const statements = h('div', { class: 'statements' });
  danger.append(h('button', { class: 'textbtn', onclick: askClear }, 'Delete all my data'));

  view.replaceChildren(h('article', { class: 'page' }, h('h1', {}, 'My Atlas'),
    h('p', { class: 'lead' }, 'This page is for your own search. All of it stays in this browser. Nobody else can see it.'),
    h('section', {}, h('h2', {}, 'Belief map'), h('p', {}, 'Read each statement and select an answer. The map shows which traditions teach the idea and which ones differ. It does not give a score, and it does not tell you your religion.'), h('p', {}, status('draft')), statements, map),
    lists,
    h('section', {}, h('h2', {}, 'Keep your data safe'), h('p', {}, 'A browser can delete its local data. Make an export file from time to time.'),
      h('p', { class: 'row' }, h('button', { class: 'btn primary', onclick: download }, 'Export my data'), h('label', { class: 'btn', for: 'import' }, 'Import a file'), upload), message, choice,
      types().length > 0 && h('p', {}, 'You always show some types of sensitive content. ', h('button', { class: 'textbtn', onclick: (e) => { store.change((d) => { d.alwaysShow = {}; }); e.target.parentNode.textContent = 'The atlas asks again before it shows sensitive content.'; } }, 'Ask me again')), danger)));
  refresh();
  return 'My Atlas';
}
