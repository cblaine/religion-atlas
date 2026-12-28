// Checks the data files against the rules of the specification (section 8.8).
// Usage: node tools/validate.mjs
// These checks find missing data. They cannot confirm that a claim is true.
import { readdir, access } from 'node:fs/promises';
import path from 'node:path';
import { root, json, readAll } from './data.mjs';

const problems = [];
const bad = (where, text) => problems.push(`${where}: ${text}`);
const need = (ok, where, text) => { if (!ok) bad(where, text); };

const STATES = ['present', 'partial', 'absent', 'uncertain', 'not-researched'];
const CAUSES = ['transmission', 'common-source', 'independent', 'unknown'];
const TYPES = ['branch', 'emergence', 'influence', 'merge'];
const LEVELS = ['speculative', 'disputed', 'probable', 'strong'];
const STATUS = ['draft', 'source-checked', 'reviewed'];
const SENS = ['sacred-image', 'restricted-knowledge', 'human-remains', 'violence', 'sexual-content', 'living-dispute', 'distress'];

const { index, sources, themes, links } = await readAll();
const [questions, beliefs, paths, bible] = await Promise.all(['questions.json', 'beliefs.json', 'paths.json', 'bible.json'].map(json));

function ids(list, where) {
  const set = new Set();
  for (const x of list) { need(!set.has(x.id), where, `the ID "${x.id}" is not unique`); set.add(x.id); }
  return set;
}
const sourceIds = ids(sources, 'sources'), traditionIds = ids(index.traditions, 'index'), themeIds = ids(themes, 'themes');
const linkIds = ids(links, 'links'), familyIds = ids(index.families, 'families');
const versions = themes.flatMap((t) => t.versions), versionIds = ids(versions, 'versions');
const questionIds = ids(questions, 'questions');
ids(beliefs, 'beliefs'); ids(paths, 'paths');
for (const k of ['gradualStarts', 'olderRoots']) for (const t of index[k]) need(traditionIds.has(t), k, `unknown tradition "${t}"`);
const tier1 = index.traditions.filter((t) => t.tier === 1);
const opened = new Set(sources.filter((s) => s.checkedOn).map((s) => s.id));

function checkDate(d, where) {
  need(d && Number.isInteger(d.earliest) && Number.isInteger(d.latest), where, 'the date is not complete');
  if (!d) return;
  need(d.earliest !== 0 && d.latest !== 0, where, 'the year 0 does not exist');
  need(d.earliest <= d.latest, where, '"earliest" is after "latest"');
  need(['historical', 'traditional'].includes(d.basis) && d.label, where, 'the date needs a basis and a label');
}
function checkSources(list, status, where) {
  need(STATUS.includes(status), where, `unknown status "${status}"`);
  for (const s of list ?? []) need(sourceIds.has(s), where, `unknown source "${s}"`);
  if (status !== 'draft') {
    need(list?.length, where, `the status is "${status}", but there is no source`);
    for (const s of list ?? []) need(opened.has(s), where, `source "${s}" was not opened (checkedOn is empty)`);
  }
}
async function checkImage(img, where) {
  if (!img) return;
  for (const k of ['file', 'alt', 'caption', 'credit', 'license', 'url']) need(img[k], where, `the image has no "${k}"`);
  try { await access(path.join(root, 'images', img.file)); } catch { bad(where, `the image file "${img.file}" does not exist`); }
  checkSens(img.sensitivity, where);
}
function checkSens(s, where) { if (s) need(SENS.includes(s.type) && s.reason, where, 'the sensitivity record needs a known type and a reason'); }

for (const s of sources) for (const k of ['type', 'perspective', 'title', 'url', 'rights']) need(s[k], `source ${s.id}`, `"${k}" is empty`);

for (const t of index.traditions) {
  const w = `tradition ${t.id}`;
  need(familyIds.has(t.family), w, `unknown family "${t.family}"`);
  checkDate(t.start, w); if (t.end) checkDate(t.end, `${w} end`);
  need(t.reach?.length && t.reach.every((r, i) => [1, 2, 3].includes(r.level) && (!i || r.from > t.reach[i - 1].from)), w, '"reach" is not correct');
  need(STATUS.includes(t.dateStatus), w, 'dateStatus is missing');
  checkSens(t.sensitivity, w);
  if (t.tier === 2) { need(t.summary, w, 'a short entry needs a summary'); continue; }
  const d = await json(`traditions/${t.id}.json`);
  need(d.id === t.id, w, 'the ID in the file is different');
  checkSources(d.sourceIds, d.status, w);
  need(d.sourceIds.length >= 1, w, 'no sources');
  for (const side of ['tradition', 'historians']) {
    need(d.origin[side]?.length, w, `the origin has no "${side}" account`);
    for (const c of d.origin[side] ?? []) checkSources(c.sourceIds, d.origin.status, `${w} origin`);
  }
  if (t.dateStatus !== 'draft') need(d.origin.status !== 'draft', w, 'the date is checked, but the origin is a draft');
  for (const e of d.events) { need(Number.isInteger(e.year) && e.year !== 0, `${w} event`, 'incorrect year'); checkSources(e.sourceIds, e.sourceIds.length ? 'source-checked' : 'draft', `${w} event "${e.label}"`); }
  for (const b of d.branches) need(b.from < b.to && b.from !== 0 && b.to !== 0, `${w} branch`, `incorrect dates for "${b.name}"`);
  for (const f of d.figures ?? []) { need(f.name && f.text, w, 'a figure needs a name and a text'); checkSources(f.sourceIds, 'source-checked', `${w} figure "${f.name}"`); }
  for (const n of d.sensitivityNotes ?? []) checkSens(n, w);
  await checkImage(d.image, w);
  for (const q of questions) need(q.answers[t.id], w, `no answer for the question "${q.id}"`);
}
for (const f of await readdir(path.join(root, 'data', 'traditions'))) need(traditionIds.has(f.replace('.json', '')), f, 'the index does not name this file');

for (const th of themes) {
  const w = `theme ${th.id}`;
  need(th.agree && th.disagree, w, 'both "agree" and "disagree" are mandatory');
  need(th.reflection?.length, w, 'no reflection questions');
  if (th.sourceIds) checkSources(th.sourceIds, th.status, w);
  checkSens(th.sensitivity, w);
  const el = ids(th.elements, w), seen = new Set(th.versions.map((v) => v.traditionId));
  for (const u of th.uncheckedDates ?? []) need(th.versions.some((v) => v.id === u), w, `uncheckedDates: unknown version "${u}"`);
  for (const v of th.versions) {
    const vw = `version ${v.id}`;
    need(traditionIds.has(v.traditionId), vw, `unknown tradition "${v.traditionId}"`);
    checkDate(v.date, vw); checkSources(v.sourceIds, v.status, vw); need(v.retelling, vw, 'no text');
    for (const e of el) need(v.elements[e], vw, `no state for the element "${e}"`);
    for (const [k, val] of Object.entries(v.elements)) { need(el.has(k), vw, `unknown element "${k}"`); need(STATES.includes(val.split('|')[0].trim()), vw, `unknown state in "${val}"`); }
    for (const p of v.passages) {
      for (const k of ['text', 'locator', 'translation', 'rights', 'sourceId']) need(p[k], vw, `a quotation has no "${k}"`);
      need(['public-domain', 'CC-BY-NC', 'CC-BY-SA', 'short-quotation'].includes(p.rights), vw, `the rights value "${p.rights}" does not permit a quotation`);
      checkSources([p.sourceId], v.status, vw);
    }
    await checkImage(v.image, vw);
    checkSens(v.sensitivity, vw);
  }
  need(seen.size === th.versions.length, w, 'a tradition has more than one version');
  for (const c of th.checkedDates ?? []) need(th.versions.some((v) => v.id === c), w, `checkedDates: unknown version "${c}"`);
  for (const t of tier1) need(seen.has(t.id) !== (t.id in th.coverage), w, `"${t.id}" needs a version or a coverage state, and not both`);
  for (const [t, s] of Object.entries(th.coverage)) need(traditionIds.has(t) && STATES.includes(s), w, `incorrect coverage "${t}: ${s}"`);
  for (const [t, list] of Object.entries(th.coverageSources)) checkSources(list, 'source-checked', `${w} note for ${t}`);
  for (const p of th.path ?? []) { need(versionIds.has(p.versionId) && LEVELS.includes(p.confidence), `${w} path`, 'unknown version or confidence'); checkSources(p.sourceIds, th.status, `${w} path`); }
}

const grouped = index.themeGroups.flatMap((g) => g.themes);
need(new Set(grouped).size === grouped.length, 'themeGroups', 'a theme is in two groups');
for (const t of themeIds) need(grouped.includes(t), 'themeGroups', `no group has the theme "${t}"`);
for (const t of grouped) need(themeIds.has(t), 'themeGroups', `unknown theme "${t}"`);

for (const b of bible.books) for (const s of b.stories) {
  const w = `bible ${b.book} ${s.ref}`;
  need(s.name && s.ref, w, 'the name or the passage is missing');
  need(s.themes?.length || s.text, w, 'a story needs a theme or a short text');
  for (const t of s.themes ?? []) need(themeIds.has(t), w, `unknown theme "${t}"`);
  for (const id of s.sourceIds ?? []) { need(sourceIds.has(id), w, `unknown source "${id}"`); }
}

for (const l of links) {
  const w = `link ${l.id}`;
  const set = l.group === 'parallel' ? versionIds : traditionIds;
  need(['parallel', 'lineage'].includes(l.group), w, 'unknown group');
  need(set.has(l.from) && set.has(l.to), w, 'an end does not exist');
  need(LEVELS.includes(l.confidence) && typeof l.directed === 'boolean' && l.explanation, w, 'confidence, direction, or explanation is missing');
  checkSources(l.sourceIds, l.status, w);
  if (l.group === 'parallel') {
    need(CAUSES.includes(l.cause), w, `unknown cause "${l.cause}"`);
    need(l.same?.length && l.different?.length, w, 'the similarities and the differences are mandatory');
    const th = themes.find((t) => t.id === l.themeId);
    need(th && [l.from, l.to].every((v) => th.versions.some((x) => x.id === v)), w, 'the versions do not belong to the theme');
  } else need(TYPES.includes(l.type) && Number.isInteger(l.year) && l.year !== 0, w, 'incorrect type or year');
  if (LEVELS.indexOf(l.confidence) > 0) need(l.sourceIds.some((s) => opened.has(s)), w, `the level "${l.confidence}" needs a checked source`);
  if (l.confidence === 'disputed') need(l.arguments?.length >= 2, w, 'a disputed link needs the arguments of both sides');
}

for (const q of questions) {
  const g = new Set(q.groups.map((x) => x.id));
  need(q.agree && q.disagree, `question ${q.id}`, 'both "agree" and "disagree" are mandatory');
  for (const [t, a] of Object.entries(q.answers)) need(traditionIds.has(t) && a.text && a.g.length && a.g.every((x) => g.has(x)), `question ${q.id}`, `incorrect answer for "${t}"`);
}
for (const t of await json('threads.json')) {
  need(questionIds.has(t.question) && t.name && t.text && t.differ, `thread ${t.id}`, 'unknown question, or a text is missing');
  for (const id of Object.keys(t.except)) need(traditionIds.has(id), `thread ${t.id}`, `unknown tradition "${id}"`);
}
for (const b of beliefs) {
  need(Object.keys(b.differ).length, `belief ${b.id}`, 'at least one tradition must differ');
  for (const t of [...Object.keys(b.teach), ...Object.keys(b.differ)]) need(traditionIds.has(t), `belief ${b.id}`, `unknown tradition "${t}"`);
  need(b.theme ? themeIds.has(b.theme) : questionIds.has(b.question), `belief ${b.id}`, 'unknown theme or question');
}

// The files of the Learn section, the daily life questions, and the comparisons of two religions.
const LEARN = ['claims', 'words', 'figures', 'teachers', 'feasts', 'theories'];
const learn = Object.fromEntries(await Promise.all(LEARN.map(async (f) => [f, await json(`learn/${f}.json`)])));
const [daily, pairs] = await Promise.all(['daily.json', 'pairs.json'].map(json));
const learnIds = Object.fromEntries(LEARN.map((f) => [f, ids(learn[f], f)])), dailyIds = ids(daily, 'daily');
const tier1Ids = new Set(tier1.map((t) => t.id));

function checkGo(go, where) {
  const [, page, id, query] = go.match(/^#\/(\w+)(?:\/([\w-]+))?(?:\?(.*))?$/) ?? [];
  const q = new URLSearchParams(query);
  const ok = { theme: themeIds, tradition: traditionIds, link: linkIds, learn: new Set([undefined, 'quiz', ...LEARN]) }[page];
  need(['river', 'compare', 'threads', 'themes', 'theme', 'tradition', 'link', 'bible', 'learn', 'my'].includes(page) && (!ok || ok.has(id)), where, `incorrect address ${go}`);
  for (const v of [q.get('v'), ...(q.get('compare')?.split(',') ?? [])].filter(Boolean)) need(themes.find((t) => t.id === id)?.versions.some((x) => x.id === v), where, `unknown version "${v}"`);
  if (q.get('q')) need((q.get('tab') === 'daily' ? dailyIds : questionIds).has(q.get('q')), where, `unknown question in ${go}`);
  if (q.get('tab') === 'pair') for (const k of ['a', 'b']) need(!q.has(k) || tier1Ids.has(q.get(k)), where, `unknown tradition in ${go}`);
  if (page === 'learn' && q.get('at')) need(learnIds[id]?.has(q.get('at')), where, `unknown place in ${go}`);
  if (page === 'river' && q.get('theme')) need(themeIds.has(q.get('theme')), where, `unknown theme in ${go}`);
}
const checkViews = (views, where) => { for (const t of Object.keys(views ?? {})) need(traditionIds.has(t), where, `unknown tradition "${t}"`); };

for (const p of paths) {
  need(p.steps.length >= 5 && p.steps.length <= 10, `path ${p.id}`, 'a path needs 5 to 10 steps');
  for (const s of p.steps) checkGo(s.go, `path ${p.id}`);
}
for (const f of LEARN) for (const x of learn[f]) {
  const w = `${f} ${x.id}`;
  need(x.sourceIds?.length, w, 'no source');
  checkSources(x.sourceIds, 'source-checked', w);
  checkSens(x.sensitivity, w);
  checkViews(x.views, w);
  if (x.go) checkGo(x.go, w);
  if (x.traditionId) need(traditionIds.has(x.traditionId), w, `unknown tradition "${x.traditionId}"`);
}
for (const c of learn.claims) {
  need(['false', 'half', 'misleading', 'disputed'].includes(c.verdict) && c.claim && c.text, `claims ${c.id}`, 'the claim, the verdict, or the text is missing');
  if (c.quote) checkSources([c.quote[2]], 'source-checked', `claims ${c.id}`);
}
const KINDS = ['year', 'light', 'spring', 'turn', 'harvest', 'freedom', 'victory', 'birth', 'holy-word', 'dead', 'memory'];
for (const f of learn.feasts) need(KINDS.includes(f.kind) && f.months.every((m) => m >= 1 && m <= 12) && f.when && f.text, `feasts ${f.id}`, 'the months, the time, or the text is not correct');
for (const t of learn.teachers) for (const k of ['when', 'start', 'turn', 'message', 'problem', 'end', 'after']) need(t[k], `teachers ${t.id}`, `"${k}" is empty`);
for (const t of learn.theories) for (const k of ['idea', 'strong', 'weak']) need(t[k], `theories ${t.id}`, `"${k}" is empty`);
for (const d of daily) {
  const g = new Set(d.groups.map((x) => x.id)), w = `daily ${d.id}`;
  need(d.agree && d.disagree, w, 'both "agree" and "disagree" are mandatory');
  checkSens(d.sensitivity, w);
  for (const t of tier1) need(d.answers[t.id], w, `no answer for "${t.id}"`);
  for (const [t, a] of Object.entries(d.answers)) {
    need(tier1Ids.has(t) && a.text && a.g.length && a.g.every((x) => g.has(x)), w, `incorrect answer for "${t}"`);
    checkSources(a.s, a.s.length ? 'source-checked' : 'draft', `${w} ${t}`);
  }
}
ids(pairs.map((p) => ({ id: [p.a, p.b].sort().join(' and ') })), 'pairs');
for (const p of pairs) {
  const w = `pair ${p.a} and ${p.b}`;
  need(tier1Ids.has(p.a) && tier1Ids.has(p.b) && p.a !== p.b, w, 'unknown tradition');
  need(p.title && p.relation && p.same?.length && p.different?.length && p.mistake, w, 'a text is missing');
  checkSens(p.sensitivity, w);
  checkSources(p.sourceIds, 'source-checked', w);
}

const count = (list) => `${list.filter((x) => x.status !== 'draft').length} of ${list.length}`;
console.log(`${index.traditions.length} traditions, ${themes.length} themes, ${sources.length} sources`);
console.log(`Source-checked: ${count(versions)} versions, ${count(links)} links`);
const used = JSON.stringify([links, themes, index, bible, learn, daily, pairs]) + JSON.stringify(await Promise.all(tier1.map((t) => json(`traditions/${t.id}.json`))));
const unused = sources.filter((s) => !used.includes(`"${s.id}"`)).map((s) => s.id);
if (unused.length) console.log(`Note: no entry uses these sources: ${unused.join(', ')}`);
for (const p of problems) console.log(`PROBLEM ${p}`);
console.log(problems.length ? `${problems.length} problems` : 'All data checks pass');
process.exitCode = problems.length ? 1 : 0;
