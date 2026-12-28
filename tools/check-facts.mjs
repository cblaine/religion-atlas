// Compares key facts with the downloaded sources.
// Usage: node tools/check-facts.mjs [file, default research/facts.txt]
// Each line of the file: entry | source | fact ; fact ; fact
// A fact is a regular expression that must occur in the text of the source.
// This check finds wrong names, numbers, and events. A person must still read the sense.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { root } from './data.mjs';

const plain = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').replace(/[’‘ʻʼ]/g, "'").replace(/\[\d+\]/g, '').replace(/\s+/g, ' ');
const texts = new Map();
async function text(id) {
  if (!texts.has(id)) texts.set(id, await readFile(path.join(root, 'research', 'cache', `${id}.txt`), 'utf8').then(plain, () => null));
  return texts.get(id);
}

const lines = (await readFile(process.argv[2] ?? path.join(root, 'research', 'facts.txt'), 'utf8')).split(/\r?\n/);
let facts = 0, bad = 0;
for (const line of lines) {
  if (!line.trim() || line.startsWith('#')) continue;
  const [entry, source, list] = line.split(' | ').map((s) => s.trim());
  const t = await text(source);
  if (t === null) { bad++; console.log(`NO SOURCE ${entry}: ${source}`); continue; }
  for (const f of list.split(' ; ')) {
    facts++;
    if (!new RegExp(plain(f.trim()), 'i').test(t)) { bad++; console.log(`NOT FOUND ${entry} | ${source} | ${f}`); }
  }
}
console.log(`${facts} facts, ${bad} not found`);
