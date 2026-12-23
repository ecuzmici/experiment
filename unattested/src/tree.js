// The family tree: one line in year 0, and what became of it.
import { at, TICKS, STEP } from './world.js';
const NS = 'http://www.w3.org/2000/svg';
const s = (t, a, ...k) => { const e = document.createElementNS(NS, t); for (const q in a) e.setAttribute(q, a[q]); e.append(...k); return e; };

export function tree(W, width, pick) {
  const slices = [...W.census.values()].sort((a, b) => a.t - b.t), T = slices.length;
  const nodes = slices.map((c) => c.langs.map((l) => ({ l, kids: [], c })));
  for (let k = 1; k < T; k++) nodes[k].forEach((n) => { n.up = nodes[k - 1][n.l.parent] || nodes[k - 1][0]; n.up.kids.push(n); });
  // keep the lines that reach the present or died out; the rest grew back into a neighbour
  const alive = (n) => (n.kids = n.kids.filter(alive)).length > 0 || n.c.t === TICKS || n.l.dead;
  alive(nodes[0][0]);
  // rows: walk the tree, neighbours on the map next to each other where possible
  const site = (n) => W.land.sites[n.l.seat], RH = 19; let row = 0;
  const lay = (n) => { n.kids.sort((a, b) => (b.kids.length || b.l.n) - (a.kids.length || a.l.n)); if (!n.kids.length) { n.y = row++; return; } n.kids.sort((a, b) => site(a).y - site(b).y); n.kids.forEach(lay); const live = n.kids; n.y = live.reduce((a, q) => a + q.y * q.l.n, 0) / live.reduce((a, q) => a + q.l.n, 0); };
  lay(nodes[0][0]);
  const H = row * RH + 34, LW = 92, x = (k) => 6 + (k / (T - 1)) * (width - LW - 6), y = (n) => n.y * RH + 14, col = (n) => { const q = at(W.V[n.l.seat], n.c.t); return `rgb(${q.rgb.map((v) => Math.round(v * 0.86)).join()})`; };
  const under = s('g', { fill: 'none', stroke: '#1b2436' }), lines = s('g', { fill: 'none' }), dots = s('g', {}), text = s('g', { 'font-size': 14.5, 'font-weight': 600, fill: '#1b2436' });
  const kept = []; const walk = (n) => { kept.push(n); n.kids.forEach(walk); }; walk(nodes[0][0]);
  const kOf = new Map(slices.map((c, k) => [c, k]));
  for (const b of kept) {
    if (!b.up) continue; const k = kOf.get(b.c), a = b.up, x0 = x(k - 1), x1 = x(k), m = (x0 + x1) / 2, w = Math.max(1.8, Math.min(9, Math.sqrt(b.l.n) * 1.25));
    const d = `M${x0} ${y(a)}C${m} ${y(a)} ${m} ${y(b)} ${x1} ${y(b)}`;
    under.append(s('path', { d, 'stroke-width': w + 1.8, 'stroke-linecap': 'round' })); lines.append(s('path', { d, stroke: col(b), 'stroke-width': w, 'stroke-linecap': 'round' }));
  }
  kept.forEach((n) => { const k = kOf.get(n.c);
    if (n.l.dead) { const a = x(k) + 9, b = y(n); dots.append(s('path', { d: `M${a - 3.5} ${b - 3.5}l7 7M${a + 3.5} ${b - 3.5}l-7 7`, stroke: '#b8125f', 'stroke-width': 2 })); text.append(s('text', { x: a + 8, y: b + 5, 'font-weight': 400, fill: '#b8125f' }, n.l.name)); }
    if (k === T - 1) { const g = s('a', { href: '#', 'aria-label': `${n.l.name}, ${n.l.n} places` }, s('rect', { x: x(k) + 4, y: y(n) - RH / 2, width: LW, height: RH, fill: 'transparent' }), s('text', { x: x(k) + 11, y: y(n) + 5 }, n.l.name)); g.addEventListener('click', (e) => { e.preventDefault(); pick(n.l.seat); }); text.append(g); }
  });
  const axis = s('g', { 'font-size': 12.5, fill: '#566172', 'text-anchor': 'middle' }, ...[0, 1000, 2000, 3000, 4000].map((v) => s('text', { x: Math.max(8, x((v / STEP / TICKS) * (T - 1))), y: H - 4, ...(v === 0 ? { 'text-anchor': 'start' } : {}) }, String(v))), ...[1000, 2000, 3000].map((v) => s('line', { x1: x((v / STEP / TICKS) * (T - 1)), x2: x((v / STEP / TICKS) * (T - 1)), y1: 2, y2: H - 18, stroke: '#dbe1df' })));
  return s('svg', { viewBox: `0 0 ${width} ${H}`, width: '100%', role: 'img', 'aria-label': `Family tree: one language in year 0, ${slices[T - 1].langs.length} in year 4000`, class: 'tree' }, axis, under, lines, dots, text);
}
