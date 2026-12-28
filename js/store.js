// Personal data. It stays in the browser of the user. Nothing here goes into a URL or to a server.

const KEY = 'religion-atlas';
const SCHEMA = 1;
const empty = () => ({ schema: SCHEMA, notes: {}, saved: {}, reflections: {}, beliefs: {}, alwaysShow: {}, path: null, visited: false });
const ANSWERS = ['agree', 'unsure', 'disagree', 'explore'];

let memory = null; // Used if the browser does not permit storage.
let failed = false;

function clean(raw) {
  const out = empty();
  const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
  const each = (src, dst, ok) => {
    for (const [k, v] of Object.entries(obj(src))) {
      if (k.length < 200 && k !== '__proto__' && ok(v)) dst[k] = v;
    }
  };
  const text = (v) => typeof v === 'string' && v.length <= 50000;
  each(raw.notes, out.notes, text);
  each(raw.reflections, out.reflections, text);
  each(raw.saved, out.saved, (v) => v === true);
  each(raw.beliefs, out.beliefs, (v) => ANSWERS.includes(v));
  each(raw.alwaysShow, out.alwaysShow, (v) => v === true);
  if (raw.path && typeof raw.path.id === 'string' && Number.isInteger(raw.path.step)) out.path = { id: raw.path.id, step: raw.path.step };
  out.visited = raw.visited === true;
  return out;
}

export function read() {
  if (memory) return memory;
  try { memory = clean(JSON.parse(localStorage.getItem(KEY)) ?? {}); }
  catch { memory = empty(); }
  return memory;
}

export function change(fn) {
  const data = read();
  fn(data);
  try { localStorage.setItem(KEY, JSON.stringify(data)); failed = false; }
  catch { failed = true; }
  dispatchEvent(new CustomEvent('atlas-store'));
  return !failed;
}

export function setText(group, key, value) {
  return change((d) => { if (value.trim()) d[group][key] = value; else delete d[group][key]; });
}

export function exportData() {
  const { notes, saved, reflections, beliefs } = read();
  return JSON.stringify({ app: KEY, schema: SCHEMA, exported: new Date().toISOString(), notes, saved, reflections, beliefs }, null, 2);
}

export function parseImport(text) {
  let raw;
  try { raw = JSON.parse(text); } catch { throw new Error('This file is not a valid JSON file.'); }
  if (raw?.app !== KEY) throw new Error('This file is not an export from the Religion Atlas.');
  if (!(raw.schema <= SCHEMA)) throw new Error('This file comes from a newer version of the atlas.');
  return clean(raw);
}

export function applyImport(incoming, mode) {
  return change((d) => {
    for (const g of ['notes', 'saved', 'reflections', 'beliefs']) {
      if (mode === 'replace') { d[g] = { ...incoming[g] }; continue; }
      for (const [k, v] of Object.entries(incoming[g])) {
        const mine = d[g][k];
        // If both files have a different text for the same entry, keep both texts.
        if ((g === 'notes' || g === 'reflections') && mine && mine !== v) d[g][k] = mine.includes(v) ? mine : `${mine}\n\n${v}`;
        else if (!(k in d[g])) d[g][k] = v;
      }
    }
  });
}

export const clearAll = () => change((d) => { Object.assign(d, empty(), { visited: true }); });
