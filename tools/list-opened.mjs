// Compares data/sources.json with the downloaded texts in research/cache.
// It lists each source without a download, each very short download, and the download dates.
// Usage: node tools/list-opened.mjs
import { stat } from 'node:fs/promises';
import path from 'node:path';
import { root, readAll } from './data.mjs';

const { sources } = await readAll();
const days = {};
for (const s of sources) {
  const file = path.join(root, 'research/cache', `${s.id}.txt`);
  try {
    const info = await stat(file);
    const day = info.mtime.toISOString().slice(0, 10);
    days[day] = (days[day] ?? 0) + 1;
    if (info.size < 1500) console.log(`SHORT ${s.id}: ${info.size} bytes`);
  } catch { console.log(`NOT DOWNLOADED ${s.id}`); }
}
console.log(days);
