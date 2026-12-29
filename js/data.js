// Loads the JSON files and connects the records.
import { expandSources, SOURCE_LISTS } from './sources.js';
import { expandTheme } from './expand.js';
import { applyAdditions } from './additions.js';
import { year } from './util.js';

const files = new Map();

export async function load(path) {
  if (!files.has(path)) {
    const job = fetch(`data/${path}`).then((r) => {
      if (!r.ok) throw new Error(`The file data/${path} did not load (HTTP ${r.status}).`);
      return r.json();
    });
    job.catch(() => files.delete(path)); // Lets "Try again" send a new request.
    files.set(path, job);
  }
  return files.get(path);
}

export const db = {
  index: null, families: new Map(), traditions: new Map(), themes: new Map(),
  versions: new Map(), links: [], linkById: new Map(), sources: new Map()
};

export async function loadCore() {
  if (db.index) return db;
  const [index, links, sources, additions, additions2, ...sets] = await Promise.all(['index.json', 'links.json', 'sources.json', 'additions.json', 'additions-2.json', ...SOURCE_LISTS].map(load));
  const [single, grouped] = await Promise.all([index.themes.map((id) => `themes/${id}.json`), index.themeSets.map((id) => `theme-sets/${id}.json`)].map((list) => Promise.all(list.map(load))));
  for (const f of index.families) db.families.set(f.id, f);
  for (const t of index.traditions) db.traditions.set(t.id, t);
  for (const s of expandSources(sources, sets)) db.sources.set(s.id, s);
  const tier1 = index.traditions.filter((t) => t.tier === 1).map((t) => t.id);
  const themes = new Map(applyAdditions(applyAdditions([...single, ...grouped.flat()], additions), additions2).map((t) => [t.id, expandTheme(t, db.sources, tier1)]));
  // The groups in the index control the order of the themes.
  for (const th of index.themeGroups.flatMap((g) => g.themes.map((id) => themes.get(id)))) {
    db.themes.set(th.id, th);
    for (const v of th.versions) db.versions.set(v.id, v);
  }
  db.links = [...links, ...[...db.themes.values()].flatMap((t) => t.links)];
  for (const l of db.links) db.linkById.set(l.id, l);
  db.index = index;
  return db;
}

export const detail = (id) => load(`traditions/${id}.json`);

// The two ends of a link as traditions. Parallel links connect versions of a theme.
export function ends(l) {
  const t = (id) => (l.group === 'parallel' ? db.traditions.get(db.versions.get(id).traditionId) : db.traditions.get(id));
  return [t(l.from), t(l.to)];
}

// How well do we know the start? "gradual": known steps. "uncertain": one start, somewhere in the range. "exact": one year.
export function startKind(t) {
  if (t.start.earliest === t.start.latest) return 'exact';
  return db.index.gradualStarts.includes(t.id) ? 'gradual' : 'uncertain';
}
export const olderRoots = (t) => db.index.olderRoots.includes(t.id);
export function startText(t) {
  const { earliest: a, latest: b } = t.start;
  const kind = startKind(t);
  const range = `${year(a)} and ${year(b)}`;
  return [kind === 'gradual' && `Grew step by step between about ${range}.`, kind === 'uncertain' && `The start is not certain. It is probably between ${range}.`,
    olderRoots(t) && 'It has older roots without a known date.'].filter(Boolean).join(' ');
}
export const linksOf =(traditionId) => db.links.filter((l) => ends(l).some((t) => t.id === traditionId));
export const versionsOf = (traditionId) => [...db.versions.values()].filter((v) => v.traditionId === traditionId);

// Splits "present | note" into its two parts.
export function element(value) {
  const [state, ...note] = (value ?? 'not-researched').split('|');
  return { state: state.trim(), note: note.join('|').trim() };
}

export const CONFIDENCE = {
  strong: { name: 'Strong evidence', rank: 4, dash: null, text: 'Most specialists agree, and there is direct evidence.' },
  probable: { name: 'Probable', rank: 3, dash: '11 5', text: 'Many specialists agree, but the evidence is indirect.' },
  disputed: { name: 'Disputed', rank: 2, dash: '5 5', text: 'Specialists publish serious arguments for different causes.' },
  speculative: { name: 'Speculative', rank: 1, dash: '1.5 5', text: 'Few specialists support it, the evidence is very weak, or we did not check it.' }
};

export const CAUSE = {
  transmission: { name: 'Contact or text', color: 'var(--c-transmission)', icon: '→', text: 'The idea moved by contact or by text.' },
  'common-source': { name: 'Common source', color: 'var(--c-common-source)', icon: '⋔', text: 'Both come from an older shared source.' },
  independent: { name: 'Independent', color: 'var(--c-independent)', icon: '∥', text: 'Each culture developed it separately.' },
  unknown: { name: 'Unknown cause', color: 'var(--c-unknown)', icon: '?', text: 'The evidence does not support a decision.' }
};

export const LINEAGE = {
  branch: { name: 'Branch', text: 'One tradition separates from another.' },
  emergence: { name: 'Emergence', text: 'A new tradition starts in the context of an older one.' },
  influence: { name: 'Influence', text: 'One tradition changes another, and both continue.' },
  merge: { name: 'Merge', text: 'Traditions combine and make a new form.' }
};

export const STATE = {
  present: 'Present', partial: 'Partial', absent: 'Not found', uncertain: 'Uncertain', 'not-researched': 'Not researched'
};

export const THEME_TYPE = { story: 'Story', ethic: 'Ethics', structure: 'Structure', practice: 'Practice', idea: 'Idea' };

// The colors are in css/atlas.css, with one set for the light mode and one for the dark mode.
export const FAMILY_COLOR = Object.fromEntries(['european', 'near-east', 'abrahamic', 'iranian', 'south-asian', 'east-asian', 'americas', 'african', 'oceanian'].map((f) => [f, `var(--f-${f})`]));
