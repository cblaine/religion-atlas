// Joins the gap-pass results (data/additions.json, data/additions-2.json) with the theme records, before they are expanded.
// The application and the tools use this file, so that both see the same data.
// README.md explains the format.

// The text for a place where the author searched the sources and found nothing.
const SEARCHED = 'A program searched the sources of this tradition in the atlas for key words, and we looked at the first results. We did not find this theme. Another source can have it.';

export function applyAdditions(themes, additions) {
  const byId = new Map(themes.map((t) => [t.id, t]));
  const theme = (id) => {
    const t = byId.get(id);
    if (!t) throw new Error(`An additions file names an unknown theme: "${id}"`);
    if (!t.gapsDone) Object.assign(t, { coverage: { ...t.coverage }, coverageNotes: { ...t.coverageNotes }, coverageSources: { ...t.coverageSources }, gapsDone: true });
    return t;
  };
  for (const [traditionId, a] of Object.entries(additions)) {
    for (const { theme: id, ...version } of a.versions ?? []) theme(id).versions.push({ ...version, traditionId });
    for (const [id, [state, note, sources]] of Object.entries(a.notes ?? {})) {
      const t = theme(id);
      t.coverage[traditionId] = state;
      t.coverageNotes[traditionId] = note;
      if (sources?.length) t.coverageSources[traditionId] = sources;
    }
    for (const id of a.searched ?? []) {
      const t = theme(id);
      t.coverage[traditionId] = 'absent';
      t.coverageNotes[traditionId] = SEARCHED;
    }
  }
  return themes;
}
