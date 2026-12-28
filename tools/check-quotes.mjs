// Compares each quotation in data/themes and data/traditions with the cached text of its source.
// It ignores line breaks, line numbers, footnote numbers, and the type of quotation mark.
// Usage: node tools/check-quotes.mjs   (first run: node tools/fetch-sources.mjs)
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { root, json, readAll } from './data.mjs';

const cacheDir = path.join(root, 'research', 'cache');

const norm = (s) => s
  .replace(/\\n/g, ' ')
  .replace(/[“”"„‘’'`´]/g, '')
  .replace(/\d+/g, ' ')
  .replace(/[\u2013\u2014-]/g, '-')
  .replace(/\s+/g, ' ')
  .replace(/ ([.,;:!?])/g, '$1')
  .toLowerCase()
  .trim();

const cache = new Map();
async function source(id) {
  if (!cache.has(id)) {
    try { cache.set(id, norm(await readFile(path.join(cacheDir, `${id}.txt`), 'utf8'))); }
    catch { cache.set(id, null); }
  }
  return cache.get(id);
}

function* passages(node) {
  if (Array.isArray(node)) { for (const n of node) yield* passages(n); return; }
  if (node && typeof node === 'object') {
    if (Array.isArray(node.passages)) yield* node.passages;
    for (const v of Object.values(node)) yield* passages(v);
  }
}

let total = 0, bad = 0;
const documents = (await readAll()).themes.map((t) => [t.id, t]);
for (const f of await readdir(path.join(root, 'data', 'traditions'))) documents.push([f, await json(`traditions/${f}`)]);
// The list of claims has quotations in the short form [text, place, source].
for (const c of await json('learn/claims.json')) if (c.quote) documents.push([`claim ${c.id}`, { passages: [{ text: c.quote[0], locator: c.quote[1], sourceId: c.quote[2] }] }]);
for (const [name, doc] of documents) {
  for (const p of passages(doc)) {
    total++;
    const text = await source(p.sourceId);
    if (text === null) { bad++; console.log(`NO CACHE  ${name}: ${p.sourceId}`); }
    else if (!text.includes(norm(p.text))) { bad++; console.log(`NOT FOUND ${name}: ${p.locator}: ${p.text.slice(0, 70)}`); }
  }
}
console.log(`${total} quotations, ${bad} problems`);
process.exitCode = bad ? 1 : 0;
