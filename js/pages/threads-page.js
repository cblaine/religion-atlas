// The most common threads. Each row is a thread, and each knot is a tradition that has it.
import { h, hashFor, link } from '../util.js';
import { db, load, STATE, THEME_TYPE, FAMILY_COLOR } from '../data.js';
import { status, swatch, gate, traditionLink } from '../ui.js';

const FIRST = 7; // At the start, the page shows themes with this number of traditions or more.
const MARK = { partial: '~', absent: '×', uncertain: '?' };

export async function threadsPage(view) {
  const [beliefs, questions] = await Promise.all([load('threads.json'), load('questions.json')]);
  const families = [...db.families.keys()];
  const columns = db.index.traditions.filter((t) => t.tier === 1).sort((a, b) => families.indexOf(a.family) - families.indexOf(b.family));

  // Both kinds of threads get the same form: { cells: Map from tradition to cell, count, ... }.
  const finish = (row) => {
    const on = columns.filter((t) => row.cells.get(t.id).href);
    return { ...row, count: on.length, families: new Set(on.map((t) => t.family)).size };
  };
  const rank = (a, b) => b.count - a.count || b.families - a.families || a.name.localeCompare(b.name);
  const beliefRows = beliefs.map((b) => {
    const { answers } = questions.find((q) => q.id === b.question);
    const href = hashFor('compare', null, { tab: 'questions', q: b.question });
    return finish({ id: `belief-${b.id}`, name: b.name, kind: 'Belief', agree: b.text, differ: b.differ, href, more: 'Read all answers',
      cells: new Map(columns.map((t) => [t.id, b.except[t.id] ? { state: 'absent', text: b.except[t.id] } : { href, text: answers[t.id].text }])) });
  }).sort(rank);
  const themeRows = [...db.themes.values()].map((th) => finish({
    id: th.id, name: th.name, kind: THEME_TYPE[th.type], type: th.type, agree: th.agree, differ: th.disagree, sensitivity: th.sensitivity, href: hashFor('theme', th.id), more: 'Open the theme',
    others: th.versions.filter((v) => db.traditions.get(v.traditionId).tier !== 1),
    cells: new Map(columns.map((t) => {
      const v = th.versions.find((x) => x.traditionId === t.id);
      return [t.id, v ? { href: hashFor('theme', th.id, { v: v.id }), text: v.title } : { state: th.coverage[t.id], text: th.coverageNotes[t.id] ?? '' }];
    }))
  })).sort(rank);

  const tip = h('div', { class: 'tip', hidden: true, 'aria-hidden': 'true' });
  const box = h('div', { class: 'threadbox' });
  let type = '', all = false;

  function cell(row, t) {
    const c = row.cells.get(t.id);
    const label = c.href ? c.text : `${row.kind === 'Belief' ? 'Different answer' : STATE[c.state]}${c.text ? `. ${c.text}` : ''}`;
    const td = h('td', { class: c.href ? 'on' : 'off' }, c.href
      ? h('a', { class: 'knot', href: c.href, style: `--c:${FAMILY_COLOR[t.family]}`, 'aria-label': `${t.name}: ${c.text}` })
      : [h('span', { class: 'miss', 'aria-hidden': 'true' }, MARK[c.state]), h('span', { class: 'sr' }, label)]);
    td.tipText = [t.name, label];
    return td;
  }

  function line(row) {
    const id = `more-${row.id}`;
    const extra = h('tr', { class: 'threadmore', id, hidden: true }, h('td', { colspan: String(columns.length + 2) }));
    const btn = h('button', { class: 'threadname', type: 'button', 'aria-expanded': 'false', 'aria-controls': id, onclick: () => {
      const open = extra.hidden;
      extra.hidden = !open;
      btn.setAttribute('aria-expanded', String(open));
      if (open && !extra.firstChild.hasChildNodes()) extra.firstChild.append(more(row));
    } }, row.name);
    return [h('tr', {}, h('th', { scope: 'row' }, btn, h('small', {}, `${row.kind} · ${row.families} ${row.families === 1 ? 'family' : 'families'}`)),
      h('td', { class: 'count' }, h('b', {}, String(row.count)), h('small', {}, ` of ${columns.length}`)), columns.map((t) => cell(row, t))), extra];
  }

  const more = (row) => h('div', { class: 'threadtext' }, gate(row.sensitivity, row.name, () => h('div', {},
    h('div', { class: 'agree' }, h('div', {}, h('h3', {}, 'What they share'), h('p', {}, row.agree)), h('div', {}, h('h3', {}, 'Where they disagree'), h('p', {}, row.differ))),
    row.others?.length > 0 && h('p', {}, 'Also in the smaller entries: ', row.others.map((v, i) => [i ? ', ' : '', traditionLink(db.traditions.get(v.traditionId))]), '.'),
    h('p', {}, link(row.href, row.more)))));

  function table(rows, caption) {
    return h('div', { class: 'scroll', tabindex: '0', role: 'region', 'aria-label': caption }, h('table', { class: 'threads' },
      h('caption', { class: 'sr' }, caption),
      h('thead', {}, h('tr', {}, h('td', {}), h('th', { scope: 'col', class: 'count' }, h('small', {}, 'Traditions')), columns.map((t) =>
        h('th', { scope: 'col', class: 'turned', style: `--c:${FAMILY_COLOR[t.family]}` }, h('a', { href: hashFor('tradition', t.id) }, t.name.replace(/ religion$/, '')))))),
      h('tbody', {}, rows.map(line))));
  }

  const themeBox = h('div', {});
  function drawThemes() {
    const fit = themeRows.filter((r) => !type || r.type === type);
    const strong = fit.filter((r) => r.count >= FIRST);
    // Some types have few common threads. Then the page shows the first six.
    const shown = all ? fit : strong.length >= 4 ? strong : fit.slice(0, 6);
    themeBox.replaceChildren(
      h('div', { class: 'chips', role: 'group', 'aria-label': 'Type of thread' }, [['', 'All types'], ...Object.entries(THEME_TYPE)].map(([id, name]) =>
        h('button', { class: 'chip', type: 'button', 'data-type': id, 'aria-pressed': String(id === type), onclick: () => { type = id; all = false; drawThemes(); themeBox.querySelector(`[data-type="${id}"]`).focus(); } }, name))),
      table(shown, 'Shared stories, ethics, practices, and places'));
    if (shown.length < fit.length || all) themeBox.append(h('p', {}, h('button', { class: 'btn', type: 'button', id: 'threads-all', onclick: () => { all = !all; drawThemes(); document.getElementById('threads-all')?.focus(); } }, all ? 'Show only the most common threads' : `Show all ${fit.length} threads`)));
  }
  drawThemes();

  const lead = [beliefRows[0], themeRows.find((r) => r.type === 'story'), themeRows.find((r) => r.type === 'ethic')];
  box.append(
    h('section', {}, h('h2', {}, 'Broad beliefs'),
      h('p', {}, status('draft'), ` All ${columns.length} full traditions have an answer here, so the numbers are easy to compare. But the beliefs are very general.`),
      table(beliefRows, 'Broad beliefs')),
    h('section', {}, h('h2', {}, 'Stories, ethics, practices, and places'),
      h('p', {}, 'These threads are more exact. An empty place on a thread means that we did not look yet, so the true number can be higher. We looked for some themes, such as the flood, in more traditions than for others. Some knots mark a distant form of the story. For example, the Iranian version of the flood is a deadly winter.'),
      themeBox),
    tip);

  // One tooltip for all cells. The same text is also in the table for screen readers.
  const show = (e) => {
    const td = e.target.closest?.('.threads tbody td');
    if (!td?.tipText) { tip.hidden = true; return; }
    tip.replaceChildren(h('strong', {}, td.tipText[0]), h('span', {}, td.tipText[1]));
    tip.hidden = false;
    const a = td.getBoundingClientRect(), b = box.getBoundingClientRect();
    tip.style.left = `${Math.max(0, Math.min(a.left - b.left + a.width / 2 - tip.offsetWidth / 2, b.width - tip.offsetWidth))}px`;
    tip.style.top = `${a.top - b.top - tip.offsetHeight - 4}px`;
  };
  box.addEventListener('pointerover', show);
  box.addEventListener('focusin', show);
  box.addEventListener('pointerleave', () => { tip.hidden = true; });
  box.addEventListener('focusout', () => { tip.hidden = true; });

  view.replaceChildren(h('article', { class: 'page wide' }, h('h1', {}, 'Common threads'),
    h('p', { class: 'lead' }, 'Which ideas appear in the most religions? Each line is a thread, and each knot is a tradition that has it.'),
    h('ul', { class: 'cards leads' }, lead.map((r) => h('li', {}, h('a', { class: 'card', href: r.href },
      h('small', {}, `Most common ${r.kind === 'Ethics' ? 'rule of life' : r.kind.toLowerCase()}`), h('span', { class: 'big' }, h('b', {}, String(r.count)), ` of ${columns.length}`), h('strong', {}, r.name))))),
    h('p', { class: 'full' }, 'Select a thread to see what the traditions share and where they disagree. Select a knot to read that version. A shared thread does not mean the same teaching, and it does not prove contact.'),
    h('div', { class: 'legend threadkey' },
      h('div', {}, h('strong', {}, 'Knots'), [...new Set(columns.map((t) => t.family))].map((f) => h('span', { class: 'key' }, swatch({ id: f }), db.families.get(f).name))),
      h('div', {}, h('strong', {}, 'Without a knot'), h('span', { class: 'key' }, h('i', { class: 'thin' }), 'Not researched'), h('span', { class: 'key' }, h('b', {}, '~'), 'Something related, but not the same thread'), h('span', { class: 'key' }, h('b', {}, '×'), 'Not found, or a different answer'), h('span', { class: 'key' }, h('b', {}, '?'), 'Uncertain'))),
    box));
  return 'Common threads';
}
