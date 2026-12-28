// Draws the timeline river. This file knows about layout and marks, not about pages.
import { FAMILY_COLOR, CAUSE, CONFIDENCE, db, ends, detail, startKind, startText, olderRoots } from './data.js';
import { year, mid } from './util.js';

const d3 = window.d3;
export const START = -3500;
export const END = 2026;
const BAND = 74; // The band for earlier evidence. It has its own scale.
const RIGHT = 14;
const FAMILY_GAP = 24;
const WIDTHS = { 1: [0, 8, 14, 22], 2: [0, 5, 8, 12] };

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ramp = (y, a, b) => (b <= a ? (y >= a ? 1 : 0) : clamp((y - a) / (b - a), 0, 1));

// Width of a stream in a given year: reach, gradual start, and gradual end.
// An uncertain start keeps its full width, because a thin line looks like a small religion. It has stripes instead.
export function widthAt(t, y) {
  const w = WIDTHS[t.tier];
  let v = w[t.reach[0].level];
  for (let i = 1; i < t.reach.length; i++) v += (w[t.reach[i].level] - w[t.reach[i - 1].level]) * ramp(y, t.reach[i].from, t.reach[i].from + 120);
  if (startKind(t) === 'gradual') v *= 0.18 + 0.82 * ramp(y, t.start.earliest, t.start.latest);
  if (t.end) v *= 1 - 0.94 * ramp(y, t.end.earliest, t.end.latest);
  return v;
}

// The first click can put a new mark below the pointer. The second click of a double-click must not select it.
const first = (e) => e.detail < 2;

const lastYear =(t) => (t.mixedFrom ? t.mixedFrom.from : t.end ? t.end.latest : END);

// The year in which the solid part of a stream starts.
const firstYear = (t) => Math.max(START, startKind(t) === 'uncertain' ? t.start.latest : t.start.earliest);

function samples(t, a, b) {
  const ys = new Set([a, b, t.start.latest, t.end?.earliest]);
  for (const r of t.reach) { ys.add(r.from); ys.add(r.from + 120); }
  for (let y = Math.ceil(a / 40) * 40; y < b; y += 40) ys.add(y);
  return [...ys].filter((y) => y != null && y >= a && y <= b).sort((m, n) => m - n);
}

export function createRiver(host, { onSelect, onLink, onVersion, onExpand }) {
  const root = d3.select(host).append('div').attr('class', 'river');
  const axisSvg = root.append('svg').attr('class', 'river-axis').attr('height', 30).attr('aria-hidden', 'true');
  const svg = root.append('svg').attr('class', 'river-svg').attr('role', 'group').attr('aria-label', 'Timeline river of religions');
  const tip = root.append('div').attr('class', 'tip').attr('hidden', '');
  const defs = svg.append('defs');
  defs.append('marker').attr('id', 'arrow').attr('viewBox', '0 0 8 8').attr('refX', 7).attr('refY', 4).attr('markerWidth', 7).attr('markerHeight', 7)
    .attr('markerUnits', 'userSpaceOnUse').attr('orient', 'auto-start-reverse').append('path').attr('d', 'M0 0L8 4L0 8Z').attr('fill', 'context-stroke');
  const clip = defs.append('clipPath').attr('id', 'plot').append('rect');
  const stripes = defs.append('g').selectAll('pattern').data(db.index.families).join('pattern').attr('id', (f) => `s-${f.id}`)
    .attr('width', 7).attr('height', 7).attr('patternUnits', 'userSpaceOnUse').attr('patternTransform', 'rotate(45)');
  stripes.append('rect').attr('width', 7).attr('height', 7).attr('fill', (f) => FAMILY_COLOR[f.id]).attr('opacity', 0.14);
  stripes.append('rect').attr('width', 2.6).attr('height', 7).attr('fill', (f) => FAMILY_COLOR[f.id]);
  const gradients = defs.append('g');
  const back = svg.append('g');
  const gRoots = svg.append('g').attr('class', 'roots').attr('aria-hidden', 'true'); // Outside the plot, because roots can be older than the scale.
  const plot = svg.append('g').attr('clip-path', 'url(#plot)');
  const gGrid = plot.append('g'), gLin = plot.append('g'), gStreams = plot.append('g'), gPar = plot.append('g');
  const gNames = plot.append('g').attr('class', 'names').attr('aria-hidden', 'true'); // Above the lines, so that the names stay readable.
  const gMarks = plot.append('g');
  const cross = plot.append('line').attr('class', 'cross').attr('hidden', '');

  let W = 0, H = 0, x0, x, rows = new Map(), state = null, transform = d3.zoomIdentity;
  const details = new Map();

  const zoom = d3.zoom().scaleExtent([1, 40])
    // The wheel moves the page. Ctrl and the wheel, or a pinch, changes the zoom.
    .filter((e) => (e.type === 'wheel' ? e.ctrlKey || e.metaKey : !e.button))
    .on('zoom', (e) => { transform = e.transform; draw(); });
  svg.call(zoom).on('dblclick.zoom', null);

  function needDetails(id) {
    if (details.has(id)) return;
    details.set(id, null);
    detail(id).then((d) => { details.set(id, d); layout(); draw(); }).catch(() => details.delete(id));
  }

  function layout() {
    rows = new Map();
    let y = 6;
    const lanes = [];
    for (const f of db.index.families) {
      const list = state.visible.filter((t) => t.family === f.id).sort((a, b) => a.start.earliest - b.start.earliest || a.name.localeCompare(b.name));
      if (!list.length) continue;
      const top = y;
      y += FAMILY_GAP;
      for (const t of list) {
        const full = t.tier === 1;
        const branches = state.expanded.has(t.id) ? details.get(t.id)?.branches ?? [] : [];
        rows.set(t.id, { t, top: y, y: y + (full ? 27 : 20), branches });
        y += (full ? 44 : 30) + branches.length * 19;
      }
      lanes.push({ f, top, bottom: y });
      y += 6;
    }
    H = y + 4;
    svg.attr('height', H);
    clip.attr('x', BAND).attr('y', 0).attr('width', Math.max(0, W - BAND)).attr('height', H);
    drawBack(lanes);
  }

  function drawBack(lanes) {
    back.selectAll('*').remove();
    back.selectAll('.lane').data(lanes).join('rect').attr('class', 'lane').attr('x', 0).attr('width', W).attr('y', (d) => d.top).attr('height', (d) => d.bottom - d.top)
      .attr('fill', (d) => FAMILY_COLOR[d.f.id]).attr('opacity', 0.055);
    // The zigzag line shows that the scale changes here.
    const zig = d3.range(0, H + 8, 8).map((yy, i) => `${BAND - 6 + (i % 2 ? 4 : -2)},${yy}`).join('L');
    back.append('path').attr('class', 'zigzag').attr('d', `M${zig}`);
    const g = back.append('g').attr('class', 'deep mark').attr('tabindex', 0).attr('role', 'button').attr('data-key', 'deep')
      .attr('aria-label', 'Göbekli Tepe, 9600 BCE. Open the About page for the scale.');
    const e = db.index.deepEvents[0];
    g.append('rect').attr('x', 2).attr('y', 34).attr('width', 60).attr('height', 58).attr('fill', 'transparent');
    g.append('circle').attr('cx', 30).attr('cy', 46).attr('r', 5);
    ['Göbekli', 'Tepe', '9600 BCE'].forEach((s, i) => g.append('text').attr('x', 30).attr('y', 64 + i * 13).attr('text-anchor', 'middle').text(s));
    g.on('pointerenter focus', (ev) => showTip(ev, e.label, [e.text])).on('pointerleave blur', hideTip);
    back.selectAll('.lanename').data(lanes).join('text').attr('class', 'lanename').attr('x', BAND + 6).attr('y', (d) => d.top + 15).text((d) => d.f.name);
  }

  const path = d3.area().x((d) => x(d.y)).y0((d) => d.c - d.w / 2).y1((d) => d.c + d.w / 2).curve(d3.curveMonotoneX);

  function draw() {
    if (!state || !W) return;
    x = transform.rescaleX(x0);
    const focusKey = document.activeElement?.getAttribute?.('data-key');
    const k = transform.k;
    if (k >= 2.5) for (const { t } of rows.values()) if (t.tier === 1) needDetails(t.id);

    const ticks = x.ticks(Math.max(4, Math.round(W / 120)));
    const name = (d) => (d === 0 ? '1 CE' : d > 0 && k > 8 ? String(d) : year(d));
    axisSvg.attr('width', W).selectAll('text').data(ticks.filter((d) => x(d) > BAND + 24 && x(d) < W - 34), (d) => d).join('text').attr('x', (d) => x(d)).attr('y', 20).attr('text-anchor', 'middle').text(name);
    gGrid.selectAll('line').data(ticks).join('line').attr('class', 'grid').attr('x1', (d) => x(d)).attr('x2', (d) => x(d)).attr('y1', 0).attr('y2', H);

    const { theme, selected } = state;
    const inTheme = theme ? new Set(theme.versions.map((v) => v.traditionId)) : null;
    const near = new Set();
    if (selected) {
      near.add(selected);
      for (const l of state.lineage) { const [a, b] = ends(l); if (a.id === selected) near.add(b.id); if (b.id === selected) near.add(a.id); }
      for (const l of state.parallel) for (const t of ends(l)) near.add(t.id);
    }
    const dim = (id) => (selected ? !near.has(id) : inTheme ? !inTheme.has(id) : false);
    drawStreams(dim, k);
    drawLineage(selected, inTheme);
    drawParallel(theme);
    if (focusKey) svg.select(`[data-key="${CSS.escape(focusKey)}"]`).node()?.focus({ preventScroll: true });
  }

  function drawStreams(dim, k) {
    const list = [...rows.values()];
    gradients.selectAll('linearGradient').data(list, (d) => d.t.id).join((enter) => {
      const g = enter.append('linearGradient').attr('gradientUnits', 'userSpaceOnUse').attr('id', (d) => `g-${d.t.id}`);
      g.append('stop').attr('offset', 0).attr('stop-opacity', 0.25);
      g.append('stop').attr('offset', 1).attr('stop-opacity', 0.88);
      return g;
    }).attr('x1', (d) => x(d.t.start.earliest)).attr('x2', (d) => Math.max(x(d.t.start.latest), x(d.t.start.earliest) + 0.01)).attr('y1', 0).attr('y2', 0)
      .selectAll('stop').attr('stop-color', function () { return FAMILY_COLOR[d3.select(this.parentNode).datum().t.family]; });

    const g = gStreams.selectAll('g.stream').data(list, (d) => d.t.id).join((enter) => {
      const n = enter.append('g').attr('class', 'stream').attr('tabindex', 0).attr('role', 'button').attr('data-key', (d) => `t:${d.t.id}`);
      n.append('rect').attr('class', 'hit').attr('fill', 'transparent');
      n.append('path').attr('class', 'dash');
      n.append('path').attr('class', 'maybe');
      n.append('path').attr('class', 'body');
      n.append('g').attr('class', 'branches');
      n.append('g').attr('class', 'events');
      n.on('click', (e, d) => { e.stopPropagation(); if (first(e)) onSelect(d.t.id); })
        .on('keydown', (e, d) => {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(d.t.id); }
          if (e.key.toLowerCase() === 'b' && d.t.tier === 1) onExpand(d.t.id);
        })
        .on('pointerenter focus', (e, d) => { if (!state.selected) hover(d.t.id); streamTip(e, d.t); })
        .on('pointerleave blur', () => { hover(null); hideTip(); });
      return n;
    });
    g.classed('faint', false).classed('dim', (d) => dim(d.t.id)).classed('selected', (d) => d.t.id === state.selected)
      .attr('aria-label', (d) => `${d.t.name}. ${d.t.start.label}. ${startText(d.t)} ${d.t.region}.`).attr('aria-pressed', (d) => String(d.t.id === state.selected));
    // Dots and a question mark: older roots without a date. Their length has no scale.
    const roots = list.filter((d) => olderRoots(d.t) && x(Math.max(START, d.t.start.earliest)) >= BAND && x(Math.max(START, d.t.start.earliest)) < W - RIGHT);
    gRoots.selectAll('g').data(roots, (d) => d.t.id).join((en) => {
      const r = en.append('g');
      [6, 13, 20].forEach((dx, i) => r.append('circle').attr('cx', -dx).attr('r', 2.6 - i * 0.5));
      r.append('text').attr('x', -31).attr('y', 5).attr('text-anchor', 'middle').text('?');
      return r;
    }).classed('dim', (d) => dim(d.t.id)).attr('transform', (d) => `translate(${x(Math.max(START, d.t.start.earliest))},${d.y})`).attr('fill', (d) => FAMILY_COLOR[d.t.family]);
    const names = gNames.selectAll('text').data(list, (d) => d.t.id).join('text')
      .attr('class', (d) => `name${d.t.tier === 2 ? ' small' : ''}${dim(d.t.id) ? ' dim' : ''}${d.t.id === state.selected ? ' selected' : ''}`).text((d) => d.t.name).nodes();
    g.each(function (d, i) {
      const n = d3.select(this), t = d.t;
      const xs = Math.max(BAND, x(Math.max(START, t.start.earliest))), xe = Math.min(W - RIGHT, x(END));
      n.select('.hit').attr('x', xs - 4).attr('width', Math.max(12, xe - xs + 8)).attr('y', d.top).attr('height', t.tier === 1 ? 42 : 28);
      const shape = (a, b) => path(samples(t, a, b).map((y) => ({ y, w: widthAt(t, y), c: d.y })));
      n.select('.body').attr('d', shape(firstYear(t), lastYear(t))).attr('fill', `url(#g-${t.id})`);
      n.select('.maybe').attr('d', startKind(t) === 'uncertain' ? shape(Math.max(START, t.start.earliest), t.start.latest) : null).attr('fill', `url(#s-${t.family})`).attr('stroke', FAMILY_COLOR[t.family]);
      const from = t.mixedFrom?.from ?? t.revival?.from;
      n.select('.dash').attr('d', from ? `M${x(from)},${d.y}L${x(END)},${d.y}` : null).attr('stroke', FAMILY_COLOR[t.family]).attr('stroke-width', from && t.mixedFrom ? 6 : 4);
      const label = d3.select(names[i]);
      // An arrow shows that the stream is later or earlier than the visible period.
      if (xs >= W - RIGHT) label.text(`${t.name} →`);
      else if (x(lastYear(t)) <= BAND) label.text(`← ${t.name}`);
      const width = t.name.length * (t.tier === 1 ? 7.6 : 6.4);
      const flip = xs + 4 + width > W - 4;
      label.attr('x', flip ? W - 6 : xs + 4).attr('text-anchor', flip ? 'end' : 'start').attr('y', d.top + (t.tier === 1 ? 12 : 11));

      n.select('.branches').selectAll('g').data(d.branches).join((en) => {
        const b = en.append('g');
        b.append('path'); b.append('line'); b.append('text');
        return b;
      }).each(function (b, i) {
        const yy = d.top + (t.tier === 1 ? 44 : 30) + i * 19 + 9, bx = clamp(x(b.from), BAND, W);
        const node = d3.select(this);
        node.select('path').attr('d', `M${x(b.from) - 14},${d.y}C${x(b.from) - 4},${d.y} ${x(b.from) - 12},${yy} ${x(b.from)},${yy}`).attr('stroke', FAMILY_COLOR[t.family]);
        node.select('line').attr('x1', x(b.from)).attr('x2', x(Math.min(b.to, END))).attr('y1', yy).attr('y2', yy).attr('stroke', FAMILY_COLOR[t.family]);
        const f = bx + b.name.length * 6.4 + 8 > W;
        node.select('text').text(b.name).attr('x', f ? W - 6 : bx + 4).attr('text-anchor', f ? 'end' : 'start').attr('y', yy - 4);
      });

      const events = k >= 2.5 && t.tier === 1 ? (details.get(t.id)?.events ?? []).filter((e) => x(e.year) > BAND && x(e.year) < W - 6) : [];
      let last = -Infinity;
      n.select('.events').selectAll('g').data(events, (e) => e.label).join((en) => {
        const m = en.append('g').attr('class', 'event');
        m.append('circle').attr('r', 12).attr('fill', 'transparent');
        m.append('circle').attr('class', 'dot').attr('r', 4);
        m.append('text').attr('y', 21).attr('x', 0);
        m.on('pointerenter', (e, v) => { e.stopPropagation(); showTip(e, `${year(v.year)}: ${v.label}`, [v.text]); });
        return m;
      }).attr('transform', (e) => `translate(${x(e.year)},${d.y})`).each(function (e) {
        const room = k >= 4 && x(e.year) > last && x(e.year) + e.label.length * 6 < W;
        if (room) last = x(e.year) + e.label.length * 6.4 + 8;
        d3.select(this).select('text').text(room ? e.label : '');
      });
    });
  }

  // A curve from one stream to the other. It leaves and arrives in the direction of time.
  function curve(xa, ya, xb, yb, bow) {
    return `M${xa},${ya}C${xa + bow},${ya} ${xb - bow},${yb} ${xb},${yb}`;
  }

  function linkMarks(sel, cls) {
    return sel.join((enter) => {
      const g = enter.append('g').attr('class', cls).attr('tabindex', 0).attr('role', 'button').attr('data-key', (d) => `l:${d.id}`);
      g.append('path').attr('class', 'halo');
      g.append('path').attr('class', 'ink');
      g.append('path').attr('class', 'wide');
      g.on('click', (e, d) => { e.stopPropagation(); if (first(e)) onLink(d.id); })
        .on('keydown', (e, d) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onLink(d.id); } })
        .on('pointerenter focus', (e, d) => linkTip(e, d)).on('pointerleave blur', hideTip);
      return g;
    });
  }

  const dash = (sel) => sel.attr('stroke-dasharray', (d) => CONFIDENCE[d.confidence].dash).attr('stroke-linecap', (d) => (d.confidence === 'speculative' ? 'round' : 'butt'));

  function drawLineage(selected, inTheme) {
    const list = state.lineage.filter((l) => ends(l).every((t) => rows.has(t.id)));
    const g = linkMarks(gLin.selectAll('g.lin').data(list, (d) => d.id), 'lin');
    g.classed('strongly', (d) => selected && ends(d).some((t) => t.id === selected)).classed('dim', (d) => (selected ? !ends(d).some((t) => t.id === selected) : !!inTheme))
      .classed('chosen', (d) => d.id === state.link)
      .attr('aria-label', (d) => { const [a, b] = ends(d); return `Connection: ${a.name} and ${b.name}, ${year(d.year)}`; });
    const shape = (d) => {
      const [a, b] = ends(d).map((t) => rows.get(t.id));
      const s = Math.sign(b.y - a.y) || 1;
      const wa = widthAt(a.t, d.year) / 2, wb = widthAt(b.t, d.year) / 2 + 2;
      const xb = x(d.year), xa = xb - 26;
      return `M${xa},${a.y + s * wa * 0.6}C${xa + 20},${a.y + s * 12} ${xb - 3},${a.y + s * 30} ${xb},${b.y - s * wb}`;
    };
    g.selectAll('path').attr('d', function () { return shape(d3.select(this.parentNode).datum()); });
    dash(g.select('.ink')).attr('marker-end', (d) => (d.directed ? 'url(#arrow)' : null));
  }

  function drawParallel(theme) {
    const pos = (v) => ({ x: x(clamp(mid(v.date), START, END)), y: rows.get(v.traditionId)?.y });
    const list = state.parallel.filter((l) => ends(l).every((t) => rows.has(t.id)));
    const g = linkMarks(gPar.selectAll('g.par').data(list, (d) => d.id), 'par').classed('chosen', (d) => d.id === state.link)
      .attr('aria-label', (d) => { const [a, b] = ends(d); return `${CAUSE[d.cause].name}, ${CONFIDENCE[d.confidence].name}: ${a.name} and ${b.name}`; });
    g.selectAll('path').attr('d', function () {
      const l = d3.select(this.parentNode).datum();
      const a = pos(db.versions.get(l.from)), b = pos(db.versions.get(l.to));
      return curve(a.x, a.y, b.x, b.y, clamp(Math.abs(b.y - a.y) * 0.35 + Math.abs(b.x - a.x) * 0.25, 30, 170));
    });
    dash(g.select('.ink')).attr('stroke', (d) => CAUSE[d.cause].color).attr('marker-end', (d) => (d.directed ? 'url(#arrow)' : null));

    const used = new Set(list.flatMap((l) => [l.from, l.to]));
    const versions = theme ? theme.versions : [...db.versions.values()].filter((v) => used.has(v.id));
    const m = gMarks.selectAll('g.version').data(versions.filter((v) => rows.has(v.traditionId)), (v) => v.id).join((enter) => {
      const n = enter.append('g').attr('class', 'version').attr('tabindex', 0).attr('role', 'button').attr('data-key', (v) => `v:${v.id}`);
      n.append('path').attr('class', 'range-halo');
      n.append('path').attr('class', 'range');
      n.append('circle').attr('r', 14).attr('fill', 'transparent');
      n.append('circle').attr('class', 'dot').attr('r', 6.5);
      n.on('click', (e, v) => { e.stopPropagation(); if (first(e)) onVersion(v); })
        .on('keydown', (e, v) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onVersion(v); } })
        .on('pointerenter focus', (e, v) => showTip(e, v.title, [db.traditions.get(v.traditionId).name, v.date.label, v.date.latest > v.date.earliest && `Possible time: ${year(v.date.earliest)} to ${year(v.date.latest)}`, !v.dateChecked && 'Date not checked', 'Select to read the story.'].filter(Boolean)))
        .on('pointerleave blur', hideTip);
      return n;
    });
    m.attr('transform', (v) => { const p = pos(v); return `translate(${p.x},${p.y})`; }).attr('aria-label', (v) => `${v.title}, ${db.traditions.get(v.traditionId).name}`);
    // The bar shows all years in which the story can have its origin. The dot is only the middle.
    m.classed('wide-range', !!theme).selectAll('.range, .range-halo').attr('d', function () {
      const v = d3.select(this.parentNode).datum(), c = pos(v).x;
      const a = x(clamp(v.date.earliest, START, END)) - c, b = x(clamp(v.date.latest, START, END)) - c;
      return b - a < 16 ? null : `M${a},-5V5M${a},0H${b}M${b},-5V5`;
    });
    m.select('.dot').attr('fill', (v) => FAMILY_COLOR[db.traditions.get(v.traditionId).family]);
  }

  function hover(id) {
    if (state.theme || state.selected) id = null; // Then the selection decides what is pale.
    svg.selectAll('g.stream, .names .name').classed('faint', (d) => id && d.t.id !== id && !state.lineage.some((l) => { const e = ends(l).map((t) => t.id); return e.includes(id) && e.includes(d.t.id); }));
    if (id || !(state.theme || state.selected)) gLin.selectAll('g.lin').classed('strongly', (d) => id && ends(d).some((t) => t.id === id)).classed('dim', (d) => id && !ends(d).some((t) => t.id === id));
  }

  function streamTip(e, t) {
    showTip(e, t.name, [t.start.label, startText(t), t.region, t.end ? `Ended: ${t.end.label}` : 'Living tradition', t.tier === 1 ? 'Select for details. Double-click for branches.' : 'Select for a short entry.']);
  }
  function linkTip(e, l) {
    const [a, b] = ends(l);
    showTip(e, `${a.name} ${l.directed ? '→' : '↔'} ${b.name}`, [l.group === 'parallel' ? `Cause: ${CAUSE[l.cause].name}` : l.type[0].toUpperCase() + l.type.slice(1), CONFIDENCE[l.confidence].name, 'Select to read why.']);
  }
  function showTip(e, title, lines) {
    tip.attr('hidden', null).html('');
    tip.append('strong').text(title);
    for (const l of lines.filter(Boolean)) tip.append('span').text(l);
    const box = root.node().getBoundingClientRect();
    const r = e.type === 'focus' ? e.target.getBoundingClientRect() : { left: e.clientX, bottom: e.clientY, width: 0 };
    const node = tip.node();
    const left = clamp(r.left - box.left + 14, 4, Math.max(4, box.width - node.offsetWidth - 4));
    let top = r.bottom - box.top + 14;
    if (r.bottom + 14 + node.offsetHeight > innerHeight) top = r.bottom - box.top - node.offsetHeight - 14;
    tip.style('left', `${left}px`).style('top', `${top}px`);
  }
  function hideTip() { tip.attr('hidden', ''); }

  svg.on('pointermove.cross', (e) => {
    if (!x || e.pointerType === 'touch') return;
    const [px] = d3.pointer(e, svg.node());
    const on = px > BAND && px < W - RIGHT;
    cross.attr('hidden', on ? null : '').attr('x1', px).attr('x2', px).attr('y1', 0).attr('y2', H);
    axisSvg.selectAll('g.now').data(on ? [Math.round(x.invert(px)) || 1] : []).join((en) => {
      const g = en.append('g').attr('class', 'now');
      g.append('rect').attr('width', 76).attr('height', 20).attr('y', 5).attr('x', -38).attr('rx', 4);
      g.append('text').attr('y', 20).attr('text-anchor', 'middle');
      return g;
    }).attr('transform', `translate(${clamp(px, 40, W - 40)},0)`).select('text').text(year);
  }).on('pointerleave.cross', () => { cross.attr('hidden', ''); axisSvg.selectAll('g.now').remove(); })
    .on('click', (e) => { if (first(e)) onSelect(null); })
    // One listener on the full drawing, because the first click can draw the stream again.
    .on('dblclick', (e) => {
      const [, py] = d3.pointer(e, svg.node());
      const row = [...rows.values()].find((r) => py >= r.top && py < r.top + (r.t.tier === 1 ? 44 : 30));
      if (row?.t.tier === 1) onExpand(row.t.id);
    });

  const observer = new ResizeObserver(() => {
    const w = host.clientWidth;
    if (!w || w === W) return;
    const oldW = W;
    W = w;
    svg.attr('width', W);
    x0 = d3.scaleLinear([START, END], [BAND + 4, W - RIGHT]);
    zoom.extent([[BAND, 0], [W, 1]]).translateExtent([[BAND, -Infinity], [W, Infinity]]);
    if (oldW && transform.k > 1) transform = d3.zoomIdentity.translate(transform.x * (W / oldW), 0).scale(transform.k);
    svg.property('__zoom', transform);
    if (state) { layout(); draw(); }
  });
  observer.observe(host);

  return {
    update(next) {
      state = next;
      for (const id of state.expanded) needDetails(id);
      if (W) { layout(); draw(); }
    },
    zoomBy(f) { zoom.scaleBy(svg, f); },
    reset() { svg.call(zoom.transform, d3.zoomIdentity); },
    era(a, b) {
      const k = clamp((x0(END) - x0(START)) / (x0(b) - x0(a)), 1, 40);
      svg.call(zoom.transform, d3.zoomIdentity.translate(BAND + 4 - x0(a) * k, 0).scale(k));
    },
    destroy() { observer.disconnect(); root.remove(); }
  };
}
