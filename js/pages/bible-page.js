// Bible stories in the order of the books, with the themes and traditions that have a parallel.
import { h, hashFor, link } from '../util.js';
import { db, load } from '../data.js';
import { swatch, cite, status } from '../ui.js';

const OWN = ['judaism', 'christianity'];

function parallel(id, part) {
  const theme = db.themes.get(id);
  const own = theme.versions.find((v) => v.traditionId === (part === 'New Testament' ? 'christianity' : 'judaism'));
  const others = theme.versions.filter((v) => !OWN.includes(v.traditionId));
  return h('div', { class: 'parallel' },
    link(hashFor('theme', id, own ? { v: own.id } : {}), theme.name),
    h('span', { class: 'chips' }, others.map((v) => {
      const t = db.traditions.get(v.traditionId);
      return h('a', { class: 'chip small', href: hashFor('theme', id, own ? { compare: `${own.id},${v.id}` } : { v: v.id }), title: own ? `Compare side by side: ${v.title}` : v.title }, swatch(t), t.name);
    })));
}

export async function biblePage(view, id) {
  const { books } = await load('bible.json');
  const slug = (b) => `book-${b.book.toLowerCase().replace(/\W+/g, '-')}`;
  const count = books.reduce((n, b) => n + b.stories.length, 0);
  view.replaceChildren(h('article', { class: 'page' }, h('h1', {}, 'Bible stories and their parallels'),
    h('p', { class: 'lead' }, `Here are ${count} Bible passages in the order of the books. Each one has a known or proposed parallel in another religion or culture.`),
    h('p', {}, 'Select a theme to read about it. Select a tradition to put its version next to the Bible version. A similarity does not prove that one text used the other. The theme page explains the possible causes and the evidence.'),
    h('p', {}, 'This list does not contain the full Bible. It contains the passages for which we found a parallel that we could describe with sources. Some known parallels are possibly not in the list yet.'),
    ['Hebrew Bible', 'New Testament'].map((part) => {
      const list = books.filter((b) => b.part === part);
      return h('section', {}, h('h2', {}, part),
        part === 'Hebrew Bible' && h('p', { class: 'muted' }, 'Christians call this part the Old Testament. The order of the books is the usual Christian order. The Jewish order is different.'),
        h('nav', { class: 'chips', 'aria-label': `Books: ${part}` }, list.map((b) => h('a', { class: 'chip', href: hashFor('bible', slug(b)) }, b.book))),
        list.map((b) => h('section', { class: 'book', id: slug(b) }, h('h3', {}, b.book),
          h('ul', { class: 'plain' }, b.stories.map((s) => h('li', { class: 'biblestory' },
            h('div', {}, h('strong', {}, s.name), h('span', { class: 'muted' }, b.book === 'Letters' ? s.ref : `${b.book} ${s.ref}`)),
            h('div', {}, (s.themes ?? []).map((t) => parallel(t, part)),
              s.text && h('p', {}, s.text, ' ', s.sourceIds ? cite(s.sourceIds) : status('draft')))))))));
    }),
    h('section', {}, h('h2', {}, 'Stories without a theme'),
      h('p', {}, 'For some famous stories, such as the burning bush in Exodus 3 and the book of Judith, we looked for a parallel outside the Bible. We did not find one with good evidence in our sources. This does not prove that none exists.'))));
  return { title: 'Bible stories', at: id };
}
