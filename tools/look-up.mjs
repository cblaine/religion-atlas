// Shows the text near a search term in the downloaded sources.
// Usage: node tools/look-up.mjs queries.txt
// Each line of the file is: source-id | regular expression | number of results | characters around each result
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const cache = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'research', 'cache');
for (const line of (await readFile(process.argv[2], 'utf8')).split('\n').filter((l) => l.trim())) {
  const [id, re, n = '1', width = '200'] = line.split(' ~ ').map((s) => s.trim());
  let text;
  try { text = (await readFile(path.join(cache, `${id}.txt`), 'utf8')).replace(/\[\d+\]|\[[a-z]\]/g, '').replace(/\s+/g, ' ');
    // This line removes the menu at the start of the page.
    text = text.slice(Math.max(0, text.indexOf('free encyclopedia'))); }
  catch { console.log(`## ${id}: NO FILE`); continue; }
  let last = -Infinity, found = 0;
  for (const m of text.matchAll(new RegExp(re, 'gi'))) {
    if (m.index - last < width) continue;
    last = m.index;
    console.log(`## ${id}: ${text.slice(Math.max(0, m.index - width / 3), m.index + Number(width))}`);
    if (++found >= Number(n)) break;
  }
  if (!found) console.log(`## ${id}: NOT FOUND ${re}`);
}
