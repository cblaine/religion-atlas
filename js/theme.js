// Light and dark mode. This file loads before the page appears, so that the wrong colors do not flash.
// Without a choice, the site follows the setting of the device.
(() => {
  const KEY = 'religion-atlas-mode';
  const device = matchMedia('(prefers-color-scheme: dark)');
  const deviceMode = () => (device.matches ? 'dark' : 'light');
  const SUN = 'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM11 1h2v4h-2zM11 19h2v4h-2zM1 11h4v2H1zM19 11h4v2h-4zM3.5 4.9l1.4-1.4 2.9 2.9-1.4 1.4zM16.2 17.6l1.4-1.4 2.9 2.9-1.4 1.4zM19.1 3.5l1.4 1.4-2.9 2.9-1.4-1.4zM6.4 16.2l1.4 1.4-2.9 2.9-1.4-1.4z';
  const MOON = 'M20.5 14.6A9 9 0 0 1 9.4 3.5a.6.6 0 0 0-.8-.7 10 10 0 1 0 12.6 12.6.6.6 0 0 0-.7-.8z';

  let choice = null;
  try { choice = localStorage.getItem(KEY); } catch { /* The browser does not permit storage. */ }
  if (!['light', 'dark'].includes(choice)) choice = null;

  function show() {
    const mode = choice ?? deviceMode();
    document.documentElement.dataset.theme = mode;
    const button = document.getElementById('mode');
    if (!button) return;
    const label = mode === 'dark' ? 'Use light mode' : 'Use dark mode';
    button.setAttribute('aria-label', label);
    button.title = label;
    button.querySelector('path').setAttribute('d', mode === 'dark' ? SUN : MOON);
  }

  function toggle() {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    // If the choice is the same as the device setting, the site follows the device again.
    choice = next === deviceMode() ? null : next;
    try { if (choice) localStorage.setItem(KEY, choice); else localStorage.removeItem(KEY); } catch { /* The choice stays until a reload. */ }
    show();
  }

  show();
  device.addEventListener('change', show);
  document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('mode').addEventListener('click', toggle);
    show();
  });
})();
