// Changes the short theme records in data/theme-sets into full records.
// The application and the tools use this file, so that both see the same data.
// README.md explains the short format.

const STATES = { '+': 'present', '~': 'partial', '-': 'absent', '?': 'uncertain' };
const state = (s) => (STATES[s[0]] ? [STATES[s[0]], s.slice(1).trim()].filter(Boolean).join(' | ') : s);

// "sources" is a Map from ID to source record. "tier1" is a list of tradition IDs.
export function expandTheme(theme, sources, tier1) {
  const short = typeof theme.elements[0] === 'string';
  if (short) {
    theme.elements = theme.elements.map((name, i) => ({ id: `e${i}`, name }));
    theme.reflection = [theme.reflection].flat();
    theme.sensitivity ??= null;
  }
  for (const v of theme.versions) {
    v.themeId = theme.id;
    v.status ??= theme.status;
    if (Array.isArray(v.date)) v.date = { earliest: v.date[0], latest: v.date[1], basis: 'historical', label: v.date[2] };
    if (Array.isArray(v.elements)) v.elements = Object.fromEntries(v.elements.map((s, i) => [`e${i}`, state(s)]));
    v.passages = (v.passages ?? []).map((p) => {
      if (!Array.isArray(p)) return p;
      const [text, locator, sourceId] = p, s = sources.get(sourceId);
      // An older source record gives the translator only in its list of authors.
      const by = s?.translation ?? (s?.authors[0]?.endsWith('(translator)') ? `${s.authors[0].replace(' (translator)', '')}, ${s.year}` : undefined);
      return { text, locator, sourceId, translation: by, rights: s?.rights };
    });
    v.dateChecked = short ? (theme.checkedDates ?? []).includes(v.id) : !(theme.uncheckedDates ?? []).includes(v.id);
  }
  // A tradition without a version is "not researched", if the theme does not say more.
  theme.coverage ??= {};
  theme.coverageNotes ??= {};
  theme.coverageSources ??= {};
  for (const id of tier1) if (!theme.versions.some((v) => v.traditionId === id)) theme.coverage[id] ??= 'not-researched';
  theme.links = (theme.links ?? []).map((l) => ({
    id: `p-${l.from}--${l.to}`, group: 'parallel', themeId: theme.id, directed: l.cause === 'transmission', status: theme.status, ...l
  }));
  return theme;
}
