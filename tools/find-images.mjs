// Searches Wikimedia Commons and prints the license data of the first results.
// Usage: node tools/find-images.mjs "search words" ["more search words" ...]
for (const q of process.argv.slice(2)) {
  const u = new URL('https://commons.wikimedia.org/w/api.php');
  u.search = new URLSearchParams({
    action: 'query', format: 'json', generator: 'search', gsrsearch: `${q} filetype:bitmap`, gsrnamespace: '6',
    gsrlimit: '4', prop: 'imageinfo', iiprop: 'url|extmetadata|size', iiurlwidth: '960'
  });
  const data = await (await fetch(u, { headers: { 'User-Agent': 'source-check/1.0' } })).json();
  console.log(`\n== ${q}`);
  for (const p of Object.values(data.query?.pages ?? {})) {
    const i = p.imageinfo[0], m = i.extmetadata;
    const strip = (s) => (s ?? '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim().slice(0, 110);
    console.log(`${p.title} | ${strip(m.LicenseShortName?.value)} | ${strip(m.Artist?.value)} | ${i.thumburl}`);
  }
}
