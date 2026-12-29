// Makes full source records from the short lists in the files data/source-sets*.json.
// The application and the tools use this file, so that both see the same records.

const JPS = 'english%7CThe%20Holy%20Scriptures:%20A%20New%20Translation%20(JPS%201917)';
// The names of the books in the addresses of ebible.org. Add a code here before you use a new book.
const WEB_CODES = { Matthew: 'MAT', Mark: 'MRK', Luke: 'LUK', John: 'JHN', Acts: 'ACT', '1 Corinthians': '1CO', Hebrews: 'HEB', James: 'JAS', Revelation: 'REV',
  Romans: 'ROM', '1 John': '1JN', '1 Peter': '1PE', '2 Peter': '2PE', Galatians: 'GAL', '2 Corinthians': '2CO', '1 Timothy': '1TI', Philippians: 'PHP' };

// Each list has the day on which its sources were opened. "lists" are these files, in order.
export const SOURCE_LISTS = ['source-sets.json', 'source-sets-2.json', 'source-sets-3.json'];
export const expandSources = (sources, lists) => [...sources, ...lists.flatMap(expandList)];

function expandList(sets) {
  const out = [];
  const add = (r) => out.push({ authors: [], year: null, type: 'text', perspective: 'tradition', rights: 'public-domain', ...r, checkedOn: sets.unopened.includes(r.id) ? null : sets.checkedOn });
  for (const [id, article] of Object.entries(sets.wikipedia)) {
    add({ id: `wiki-${id}`, type: 'web', perspective: 'reference', title: article, authors: ['Wikipedia contributors'], url: `https://en.wikipedia.org/wiki/${encodeURI(article.replaceAll(' ', '_'))}`, rights: 'CC-BY-SA' });
  }
  for (const [id, title, translator, year, url] of sets.texts) {
    add({ id, title, authors: [`${translator} (translator)`], year, url, translation: `${translator}, ${year}` });
  }
  for (const ref of sets.hebrewBible) {
    const [, book, place] = ref.match(/^(.+) ([\d:-]+)$/);
    const path = `${book.replaceAll(' ', '_')}.${place.replace(':', '.')}`;
    add({ id: `jps-${ref.toLowerCase().replace(/[ :]/g, '-')}`, title: ref, authors: ['Jewish Publication Society (translator)'], year: 1917, translation: 'Jewish Publication Society, 1917', url: `https://www.sefaria.org/${path}`, fetchUrl: `https://www.sefaria.org/api/v3/texts/${path}?version=${JPS}` });
  }
  for (const ref of sets.newTestament) {
    // The reader gets a normal page at the first verse. The tools get plain data.
    const [, book, chapter, verse] = ref.match(/^(.+) (\d+):(\d+)/);
    add({ id: `web-${ref.toLowerCase().replace(/[ :]/g, '-')}`, title: `${ref} (World English Bible)`, translation: 'World English Bible', url: `https://ebible.org/eng-web/${WEB_CODES[book]}${chapter.padStart(2, '0')}.htm#V${verse}`, fetchUrl: `https://bible-api.com/${encodeURIComponent(ref)}?translation=web` });
  }
  for (const [n, name] of Object.entries(sets.quran)) {
    add({ id: `quran-${n}`, title: `Qur'an ${n} (${name})`, authors: ['Marmaduke Pickthall (translator)'], year: 1930, translation: 'Marmaduke Pickthall, 1930', url: `https://quran.com/${n}`, fetchUrl: `https://api.alquran.cloud/v1/surah/${n}/en.pickthall` });
  }
  return out;
}
