// Downloads each source in a list and saves it as plain text in research/cache.
// The cache lets check-quotes.mjs compare quotations with the source, word by word.
// Usage: node tools/fetch-sources.mjs [list.json] [--force]
// The list is an array of { id, url } records. The default list is data/sources.json.
// A source can have a `fetchUrl`, if a different address gives cleaner text.
import { readFile, writeFile, mkdir, access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { expandSources, SOURCE_LISTS } from '../js/sources.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cache = path.join(root, 'research', 'cache');
const args = process.argv.slice(2);
const force = args.includes('--force');
const listFile = args.find((a) => !a.startsWith('--')) ?? path.join(root, 'data', 'sources.json');

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', mdash: '—', ndash: '–',
  lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', hellip: '…' };

function toText(html) {
  return html
    .replace(/<(script|style|noscript|svg)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<(br|\/p|\/div|\/li|\/h\d|\/tr)[^>]*>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&(\w+);/g, (m, n) => ENTITIES[n] ?? m)
    .replace(/[ \t\r]+/g, ' ')
    .replace(/\n\s*\n+/g, '\n');
}

async function exists(file) {
  try { await access(file); return true; } catch { return false; }
}

async function fetchOne({ id, url, fetchUrl }, retry = false) {
  const file = path.join(cache, `${id}.txt`);
  if (!force && await exists(file)) return `cached  ${id}`;
  if (!url && !fetchUrl) return `no-url  ${id}`;
  try {
    const res = await fetch(fetchUrl ?? url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; source-check/1.0)', Accept: 'text/html,application/json,*/*' },
      signal: AbortSignal.timeout(40000)
    });
    // Some sites limit the number of requests. Wait, and then try one more time.
    if (res.status === 429 && !retry) {
      await new Promise((r) => setTimeout(r, 35000));
      return fetchOne({ id, url, fetchUrl }, true);
    }
    if (!res.ok) return `HTTP ${res.status} ${id} ${fetchUrl ?? url}`;
    const type = res.headers.get('content-type') ?? '';
    if (type.includes('pdf')) return `PDF     ${id} (not converted)`;
    const text = toText(await res.text());
    await writeFile(file, text, 'utf8');
    return `ok      ${id} ${text.length}`;
  } catch (err) {
    return `ERROR   ${id} ${err.cause?.code ?? err.message}`;
  }
}

await mkdir(cache, { recursive: true });
let list = JSON.parse(await readFile(listFile, 'utf8'));
if (listFile.endsWith('sources.json')) list = expandSources(list, await Promise.all(SOURCE_LISTS.map(async (f) => JSON.parse(await readFile(path.join(root, 'data', f), 'utf8')))));
const queue = [...list];
await Promise.all(Array.from({ length: 5 }, async () => {
  while (queue.length) console.log(await fetchOne(queue.shift()));
}));
