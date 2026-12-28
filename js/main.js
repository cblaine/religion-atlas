// Starts the application and connects each address (#/page/id?parameters) with a page.
import { h, parseHash, hashFor, link, announce } from './util.js';
import { loadCore } from './data.js';
import { riverPage } from './pages/river-page.js';
import { traditionPage } from './pages/tradition-page.js';
import { themesPage, themePage } from './pages/theme-page.js';
import { comparePage } from './pages/compare-page.js';
import { biblePage } from './pages/bible-page.js';
import { threadsPage } from './pages/threads-page.js';
import { learnPage } from './pages/learn-page.js';
import { myPage } from './pages/my-page.js';
import { linkPage, pathsPage, searchPage, aboutPage, drawPathbar } from './pages/other-pages.js';

const view = document.getElementById('view');
const search = document.getElementById('search');
let river = null, ticket = 0, lastPage = '';

const pages = {
  tradition: ({ id }) => traditionPage(view, id),
  themes: ({ id }) => themesPage(view, id),
  bible: ({ id }) => biblePage(view, id),
  threads: () => threadsPage(view),
  theme: ({ id, params }) => themePage(view, id, params),
  compare: ({ params }) => comparePage(view, params),
  link: ({ id }) => linkPage(view, id),
  learn: ({ id, params }) => learnPage(view, id, params),
  paths: () => pathsPage(view),
  my: () => myPage(view),
  search: ({ params }) => searchPage(view, params.get('q') ?? ''),
  about: () => aboutPage(view)
};

async function route() {
  const mine = ++ticket;
  const r = parseHash();
  try {
    await loadCore();
    if (mine !== ticket) return;
    for (const a of document.querySelectorAll('[data-nav]')) {
      const on = a.dataset.nav === ({ theme: 'themes', paths: 'learn' }[r.page] ?? r.page);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    }
    if (r.page === 'river') {
      document.title = 'Religion Atlas';
      if (river) river.update(r.params);
      else { river = riverPage(view, r.params); scrollTo(0, 0); }
      lastPage = 'river';
      return;
    }
    river?.destroy();
    river = null;
    // In these lists, the second part of the address is only a place on the page.
    const key = ['themes', 'bible'].includes(r.page) ? r.page : `${r.page}/${r.id}`;
    const samePage = lastPage === key;
    const result = await pages[r.page]?.(r);
    if (mine !== ticket) return;
    if (!result) { missing(); return; }
    const { title, at } = typeof result === 'string' ? { title: result } : result;
    document.title = `${title} · Religion Atlas`;
    lastPage = key;
    const target = at && document.getElementById(at);
    if (target) target.scrollIntoView();
    else if (!samePage) scrollTo(0, 0);
    if (!samePage) { view.focus({ preventScroll: true }); announce(title); }
  } catch (err) {
    if (mine !== ticket) return;
    console.error(err);
    river?.destroy();
    river = null;
    view.replaceChildren(h('div', { class: 'page error' }, h('h1', {}, 'The atlas did not load'), h('p', {}, err.message),
      location.protocol === 'file:' && h('p', {}, 'You opened the file directly from the disk. A browser blocks data files in this case. Start a local web server. The README file explains how.'),
      h('button', { class: 'btn primary', onclick: route }, 'Try again')));
  }
}

function missing() {
  document.title = 'Not found · Religion Atlas';
  lastPage = '';
  view.replaceChildren(h('div', { class: 'page' }, h('h1', {}, 'This page does not exist'), h('p', {}, 'The address is possibly old or incomplete. ', link('#/river', 'Go to the river'), '.')));
}

search.addEventListener('submit', (e) => {
  e.preventDefault();
  const q = document.getElementById('q').value.trim();
  if (q) location.hash = hashFor('search', null, { q });
});
document.getElementById('skip').addEventListener('click', (e) => { e.preventDefault(); view.focus(); view.scrollIntoView(); });
addEventListener('hashchange', route);
// Other pages can end with a wrong scroll position, because the path bar changes its height.
drawPathbar();
route();
