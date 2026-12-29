// Reads the data files and expands the short records, in the same way as the application.
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { expandSources, SOURCE_LISTS } from '../js/sources.js';
import { expandTheme } from '../js/expand.js';
import { applyAdditions } from '../js/additions.js';

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const json = async (f) => JSON.parse(await readFile(path.join(root, 'data', f), 'utf8'));

export async function readAll() {
  const [index, links, plainSources, additions, additions2, ...sets] = await Promise.all(['index.json', 'links.json', 'sources.json', 'additions.json', 'additions-2.json',...SOURCE_LISTS].map(json));
  const sources = expandSources(plainSources, sets);
  const byId = new Map(sources.map((s) => [s.id, s]));
  const tier1 = index.traditions.filter((t) => t.tier === 1).map((t) => t.id);
  const single = await Promise.all(index.themes.map((t) => json(`themes/${t}.json`)));
  const grouped = await Promise.all(index.themeSets.map((t) => json(`theme-sets/${t}.json`)));
  const themes = applyAdditions(applyAdditions([...single, ...grouped.flat()], additions), additions2).map((t) => expandTheme(t, byId, tier1));
  return { index, sources, themes, links: [...links, ...themes.flatMap((t) => t.links)] };
}
