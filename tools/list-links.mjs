// Lists the links on a contents page whose text matches a pattern.
// This helps to find the exact page of a source. Usage: node tools/list-links.mjs <url> [regex]
const [url, pattern = '.'] = process.argv.slice(2);
const re = new RegExp(pattern, 'i');
const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; source-check/1.0)' } });
const html = await res.text();
const seen = new Set();
for (const [, href, inner] of html.matchAll(/<a\b[^>]*href=["']?([^"' >]+)[^>]*>([\s\S]*?)<\/a>/gi)) {
  const text = inner.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  const line = `${new URL(href, url).href}  |  ${text}`;
  if (re.test(text) && !seen.has(line)) { seen.add(line); console.log(line); }
}
