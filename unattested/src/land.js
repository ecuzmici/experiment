// The ground: height, rivers, places, and who can easily walk to whom.
import { Rng } from './rng.js';
import { exp, log, pow, sin, cos, hypot } from './dmath.js';

export const G = 300;       // grid cells per side
export const SIZE = 1000;   // map units per side
const U = SIZE / G;

function noise2(seed) {
  const r = new Rng('noise', seed);
  const perm = new Uint8Array(512), gx = new Float32Array(256), gy = new Float32Array(256);
  const p = r.shuffle(Array.from({ length: 256 }, (_, i) => i));
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
  for (let i = 0; i < 256; i++) { const a = r.next() * Math.PI * 2; gx[i] = cos(a); gy[i] = sin(a); }
  const f = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), X = xi & 255, Y = yi & 255, fx = x - xi, fy = y - yi;
    const a = perm[X] + Y, b = perm[X + 1] + Y;
    const d = (h, dx, dy) => gx[perm[h]] * dx + gy[perm[h]] * dy;
    const u = f(fx), v = f(fy);
    const n0 = d(a, fx, fy) + u * (d(b, fx - 1, fy) - d(a, fx, fy));
    const n1 = d(a + 1, fx, fy - 1) + u * (d(b + 1, fx - 1, fy - 1) - d(a + 1, fx, fy - 1));
    return (n0 + v * (n1 - n0)) * 1.5;
  };
}
function fbm(n, x, y, oct) {
  let s = 0, a = 0.5, f = 1;
  for (let o = 0; o < oct; o++) { s += a * n(x * f + o * 17.3, y * f - o * 9.1); a *= 0.5; f *= 2.03; }
  return s;
}

class Heap {
  constructor(cap) { this.k = new Float64Array(cap); this.v = new Int32Array(cap); this.n = 0; }
  push(k, v) {
    if (this.n >= this.k.length) { const nk = new Float64Array(this.k.length * 2), nv = new Int32Array(this.k.length * 2); nk.set(this.k); nv.set(this.v); this.k = nk; this.v = nv; }
    let i = this.n++;
    while (i > 0) { const p = (i - 1) >> 1; if (this.k[p] <= k) break; this.k[i] = this.k[p]; this.v[i] = this.v[p]; i = p; }
    this.k[i] = k; this.v[i] = v;
  }
  pop() {
    const v = this.v[0]; this.key = this.k[0];
    const k = this.k[--this.n], w = this.v[this.n];
    let i = 0;
    for (;;) {
      let c = 2 * i + 1; if (c >= this.n) break;
      if (c + 1 < this.n && this.k[c + 1] < this.k[c]) c++;
      if (this.k[c] >= k) break;
      this.k[i] = this.k[c]; this.v[i] = this.v[c]; i = c;
    }
    this.k[i] = k; this.v[i] = w;
    return v;
  }
}
const gauss = (q) => exp(-q * q);
const N8 = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];

export function makeLand(seed) {
  const rng = new Rng('land', seed);
  const n1 = noise2(seed + ':a'), n2 = noise2(seed + ':b'), n3 = noise2(seed + ':c');
  const NN = G * G;
  const H = new Float32Array(NN), W = new Float32Array(NN); // W steers the water

  // mountain spines: a couple of wandering lines
  const spines = [];
  const count = rng.int(2, 3);
  const baseAng = rng.range(0, Math.PI);
  for (let k = 0; k < count; k++) {
    let ang = baseAng + (k === 0 ? 0 : rng.range(0.7, 2.2) * (rng.chance(0.5) ? 1 : -1));
    let x = 0.5 + rng.range(-0.2, 0.2), y = 0.5 + rng.range(-0.2, 0.2);
    const len = rng.range(0.42, 0.75), step = 0.02, pts = [];
    x -= cos(ang) * len / 2; y -= sin(ang) * len / 2;
    for (let d = 0; d < len; d += step) { pts.push([x, y, sin(Math.PI * d / len)]); ang += rng.gauss() * 0.13; x += cos(ang) * step; y += sin(ang) * step; }
    spines.push({ pts, h: rng.range(0.55, 0.95) * (k === 0 ? 1.1 : 0.9), w: rng.range(0.02, 0.036) });
  }
  const sq = rng.range(0.84, 1.19), rot = rng.range(0, Math.PI), ox = 0, oy = 0;
  // gulfs bite in, islands sit off
  const bites = [], extra = [];
  { const n = rng.int(2, 4), a0 = rng.range(0, 6.28);
    for (let k = 0; k < n; k++) { const a = a0 + (k + rng.range(-0.25, 0.25)) * 6.28 / n, r0 = rng.range(0.24, 0.42), dir = a + rng.range(-0.5, 0.5); bites.push([0.5 + cos(a) * r0, 0.5 + sin(a) * r0, cos(dir), sin(dir), rng.range(0.035, 0.075), rng.range(0.16, 0.3)]); }
    const m = rng.int(2, 5);
    for (let k = 0; k < m; k++) { const a = rng.range(0, 6.28), r0 = rng.range(0.38, 0.47); extra.push([0.5 + cos(a) * r0, 0.5 + sin(a) * r0, rng.range(0.018, 0.05)]); } }
  const cr = cos(rot), sr = sin(rot);
  for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) {
    const x = (i + 0.5) / G, y = (j + 0.5) / G;
    const wx = x + 0.09 * fbm(n1, x * 3, y * 3, 3), wy = y + 0.09 * fbm(n2, x * 3, y * 3, 3);
    let dx = wx - 0.5 - ox, dy = wy - 0.5 - oy;
    const rx = (dx * cr + dy * sr) * sq, ry = (-dx * sr + dy * cr) / sq;
    const r = Math.sqrt(rx * rx + ry * ry) / 0.455;
    let h = 0.36 - 0.52 * pow(r, 3) + 0.72 * fbm(n3, x * 3.7, y * 3.7, 6);
    for (const b of bites) { const ex = wx - b[0], ey = wy - b[1], al = ex * b[2] + ey * b[3], ac = -ex * b[3] + ey * b[2]; if (al > -0.02) h -= 0.75 * gauss(ac / (b[4] * (0.55 + 3 * Math.max(0, al)))) * Math.min(1, (al + 0.02) / 0.05); }
    for (const e of extra) { const d = hypot(wx - e[0], wy - e[1]) / e[2]; h += 0.75 * exp(-d * d); }
    // bays: a wide noise that bites the coast
    h -= 0.3 * Math.max(0, n1(x * 2.9 + 40, y * 2.9 - 12) - 0.15) * Math.min(1, r * 1.3);
    // keep the sheet's margin wet
    const m = Math.min(x, y, 1 - x, 1 - y) + 0.16 * fbm(n2, x * 5 + 3, y * 5 + 8, 3);
    h -= Math.max(0, 0.075 - m) * 7 + Math.max(0, 0.02 - Math.min(x, y, 1 - x, 1 - y)) * 40;
    let ridge = 0;
    for (const sp of spines) {
      let best = 9, bt = 0;
      for (const p of sp.pts) { const d = (p[0] - wx) * (p[0] - wx) + (p[1] - wy) * (p[1] - wy); if (d < best) { best = d; bt = p[2]; } }
      const d = Math.sqrt(best);
      const rough = 1 + 0.55 * fbm(n2, x * 9, y * 9, 3);
      ridge = Math.max(ridge, sp.h * exp(-(d / sp.w) * (d / sp.w) * 0.7) * (0.35 + 0.65 * Math.sqrt(bt)) * rough);
    }
    if (h > -0.02) h += ridge * Math.min(1, (h + 0.02) * 5);
    H[j * G + i] = h;
    W[j * G + i] = 0.5 + 0.42 * fbm(n1, x * 7 + 9, y * 7 - 4, 4) + 1.1 * ridge;
  }
  // drop specks, keep real islands; fill puddles
  const land = new Uint8Array(NN);
  for (let i = 0; i < NN; i++) land[i] = H[i] > 0 ? 1 : 0;
  const label = new Int32Array(NN).fill(-1), sizes = [];
  const flood = (start, val, id) => {
    const st = [start]; label[start] = id; let n = 0;
    while (st.length) {
      const c = st.pop(); n++;
      const x = c % G, y = (c / G) | 0;
      for (let q = 0; q < 4; q++) { const nx = x + N8[q][0], ny = y + N8[q][1]; if (nx < 0 || ny < 0 || nx >= G || ny >= G) continue; const d = ny * G + nx; if (label[d] < 0 && land[d] === val) { label[d] = id; st.push(d); } }
    }
    return n;
  };
  for (let i = 0; i < NN; i++) if (label[i] < 0) sizes.push([flood(i, land[i], sizes.length), land[i]]);
  const mainSea = label[0];
  for (let i = 0; i < NN; i++) {
    const [n, v] = sizes[label[i]];
    if (v === 1 && n < 40) { land[i] = 0; H[i] = -0.02; }
    if (v === 0 && label[i] !== mainSea) { land[i] = 1; H[i] = 0.012; }
  }

  // water runs downhill
  const down = new Int32Array(NN).fill(-1), order = new Int32Array(NN);
  const F = new Float32Array(NN), seen = new Uint8Array(NN);
  let heap = new Heap(NN), on = 0;
  for (let i = 0; i < NN; i++) if (!land[i]) { const x = i % G, y = (i / G) | 0; for (let q = 0; q < 8; q++) { const nx = x + N8[q][0], ny = y + N8[q][1]; if (nx >= 0 && ny >= 0 && nx < G && ny < G && land[ny * G + nx]) { seen[i] = 1; heap.push(0, i); break; } } }
  while (heap.n) {
    const c = heap.pop(), x = c % G, y = (c / G) | 0;
    if (land[c]) order[on++] = c;
    for (let q = 0; q < 8; q++) {
      const nx = x + N8[q][0], ny = y + N8[q][1]; if (nx < 0 || ny < 0 || nx >= G || ny >= G) continue;
      const d = ny * G + nx; if (seen[d] || !land[d]) continue;
      seen[d] = 1; down[d] = c; F[d] = Math.max(W[d], F[c] + 1e-5);
      heap.push(F[d] + 0.09 * rng.next(), d);
    }
  }
  const flow = new Float32Array(NN);
  for (let k = on - 1; k >= 0; k--) { const c = order[k]; flow[c] += 1 + 2.2 * Math.max(0, H[c]); const d = down[c]; if (d >= 0) flow[d] += flow[c]; }

  // name-worthy rivers: follow each mouth upstream along the fattest branch
  const RT = 150;
  const isRiver = new Uint8Array(NN), riverId = new Int16Array(NN).fill(-1);
  for (let i = 0; i < NN; i++) if (land[i] && flow[i] > RT) isRiver[i] = 1;
  const ups = new Map();
  for (let k = 0; k < on; k++) { const c = order[k]; if (isRiver[c]) { const d = down[c]; if (!ups.has(d)) ups.set(d, []); ups.get(d).push(c); } }
  const rivers = [];
  const starts = [];
  for (let k = 0; k < on; k++) { const c = order[k]; if (isRiver[c] && !land[down[c]]) starts.push([c, -1]); }
  starts.sort((a, b) => flow[b[0]] - flow[a[0]]);
  const queue = starts;
  while (queue.length) {
    const [mouth, parent] = queue.shift();
    const cells = []; let c = mouth;
    const id = rivers.length;
    while (c !== undefined && riverId[c] < 0) {
      cells.push(c); riverId[c] = id;
      const u = (ups.get(c) || []).filter((d) => riverId[d] < 0).sort((a, b) => flow[b] - flow[a]);
      for (let q = 1; q < u.length; q++) queue.push([u[q], id]);
      c = u[0];
    }
    rivers.push({ id, parent, cells, mouth, into: down[mouth], flow: flow[mouth], len: cells.length });
  }

  // places to live
  const coastDist = distTo(land, 0), riverDist = new Float32Array(NN).fill(99);
  { const q = []; for (let i = 0; i < NN; i++) if (isRiver[i]) { riverDist[i] = 0; q.push(i); } let h = 0; while (h < q.length) { const c = q[h++], x = c % G, y = (c / G) | 0; if (riverDist[c] > 12) continue; for (let k = 0; k < 4; k++) { const nx = x + N8[k][0], ny = y + N8[k][1]; if (nx < 0 || ny < 0 || nx >= G || ny >= G) continue; const d = ny * G + nx; if (land[d] && riverDist[d] > riverDist[c] + 1) { riverDist[d] = riverDist[c] + 1; q.push(d); } } } }
  const cand = [];
  for (let i = 0; i < NN; i++) {
    if (!land[i] || coastDist[i] < 1.5) continue;
    const h = H[i]; if (h > 0.85) continue;
    let s = 1 - 0.9 * h + 0.5 * exp(-riverDist[i] / 2) + 0.25 * exp(-coastDist[i] / 4);
    cand.push([s * (0.5 + 0.5 * rng.next()), i]);
  }
  cand.sort((a, b) => b[0] - a[0]);
  const sites = [], cellR = new Float32Array(NN);
  for (const [, i] of cand) {
    const x = i % G, y = (i / G) | 0, r = 12.6 + 12 * Math.max(0, H[i] - 0.25);
    let ok = true;
    for (const s of sites) { const dx = s.gx - x, dy = s.gy - y; if (dx * dx + dy * dy < (r + s.r) * (r + s.r) / 4) { ok = false; break; } }
    if (ok) sites.push({ gx: x, gy: y, r, cell: i });
    if (sites.length >= 240) break;
  }
  sites.forEach((s, i) => { s.i = i; s.x = (s.gx + 0.5) * U; s.y = (s.gy + 0.5) * U; s.h = H[s.cell]; s.coast = coastDist[s.cell] < 5; s.river = -1; });

  // territories: everyone walks outward until they meet, and mountains are slow
  const owner = new Int16Array(NN).fill(-1), cost = new Float32Array(NN).fill(1e9);
  heap = new Heap(NN * 2);
  for (const s of sites) { cost[s.cell] = 0; owner[s.cell] = s.i; heap.push(0, s.cell); }
  const MAXC = 27;
  while (heap.n) {
    const c = heap.pop(), k = heap.key; if (k > cost[c]) continue;
    const x = c % G, y = (c / G) | 0;
    for (let q = 0; q < 8; q++) {
      const nx = x + N8[q][0], ny = y + N8[q][1]; if (nx < 0 || ny < 0 || nx >= G || ny >= G) continue;
      const d = ny * G + nx; if (!land[d]) continue;
      const slope = Math.abs(H[d] - H[c]);
      let w = N8[q][2] * (1 + 2.2 * Math.max(0, H[d] - 0.22) + 9 * slope);
      if (isRiver[d] !== isRiver[c] && flow[isRiver[d] ? d : c] > 900) w += 2.2; // a wide river takes some crossing
      const nk = k + w;
      if (nk < cost[d] && nk < MAXC) { cost[d] = nk; owner[d] = owner[c]; heap.push(nk, d); }
    }
  }
  // roads: the cheapest meeting point of each pair of neighbours
  const pair = new Map();
  const meet = (a, b, w) => { const k = a < b ? a * 1000 + b : b * 1000 + a; const o = pair.get(k); if (o === undefined || w < o.w) pair.set(k, { a: Math.min(a, b), b: Math.max(a, b), w, sea: false }); };
  for (let i = 0; i < NN; i++) {
    if (owner[i] < 0) continue;
    const x = i % G;
    if (x + 1 < G && owner[i + 1] >= 0 && owner[i + 1] !== owner[i]) meet(owner[i], owner[i + 1], cost[i] + cost[i + 1] + 1);
    if (i + G < NN && owner[i + G] >= 0 && owner[i + G] !== owner[i]) meet(owner[i], owner[i + G], cost[i] + cost[i + G] + 1);
  }
  // sea roads
  const so = new Int16Array(NN).fill(-1), sc = new Float32Array(NN).fill(1e9);
  heap = new Heap(NN * 2);
  for (const s of sites) if (s.coast) {
    let best = -1, bd = 1e9;
    for (let dy = -7; dy <= 7; dy++) for (let dx = -7; dx <= 7; dx++) { const x = s.gx + dx, y = s.gy + dy; if (x < 0 || y < 0 || x >= G || y >= G) continue; const c = y * G + x; if (!land[c] && label[c] === mainSea) { const d = dx * dx + dy * dy; if (d < bd) { bd = d; best = c; } } }
    if (best >= 0) { s.port = best; if (3 < sc[best]) { sc[best] = 3; so[best] = s.i; heap.push(3, best); } }
  }
  while (heap.n) {
    const c = heap.pop(), k = heap.key; if (k > sc[c]) continue;
    const x = c % G, y = (c / G) | 0;
    for (let q = 0; q < 8; q++) { const nx = x + N8[q][0], ny = y + N8[q][1]; if (nx < 0 || ny < 0 || nx >= G || ny >= G) continue; const d = ny * G + nx; if (land[d]) continue; const nk = k + N8[q][2] * 0.8; if (nk < sc[d] && nk < 34) { sc[d] = nk; so[d] = so[c]; heap.push(nk, d); } }
  }
  const seaPair = new Map();
  for (let i = 0; i < NN; i++) {
    if (so[i] < 0) continue;
    for (const d of [i + 1, i + G]) { if (d >= NN || so[d] < 0 || so[d] === so[i]) continue; const a = Math.min(so[i], so[d]), b = Math.max(so[i], so[d]), k = a * 1000 + b, w = sc[i] + sc[d] + 1; const o = seaPair.get(k); if (!o || w < o.w) seaPair.set(k, { a, b, w: w * 1.15 + 6, sea: true }); }
  }
  for (const [k, e] of seaPair) if (!pair.has(k)) pair.set(k, e);
  const edges = [...pair.values()];
  // make sure nobody is stranded
  const uf = sites.map((_, i) => i), find = (a) => { while (uf[a] !== a) a = uf[a] = uf[uf[a]]; return a; };
  for (const e of edges) uf[find(e.a)] = find(e.b);
  for (;;) {
    const root = find(0); let best = null;
    for (const s of sites) if (find(s.i) !== root) for (const t of sites) if (find(t.i) === root) { const d = hypot(s.gx - t.gx, s.gy - t.gy); if (!best || d < best.d) best = { d, a: Math.min(s.i, t.i), b: Math.max(s.i, t.i) }; }
    if (!best) break;
    edges.push({ a: best.a, b: best.b, w: best.d * 1.2 + 10, sea: true }); uf[find(best.a)] = find(best.b);
  }
  for (const e of edges) e.g = exp(-Math.max(0, e.w - 9) / 13);   // how easily talk passes along it
  const nb = sites.map(() => []);
  for (const e of edges) { nb[e.a].push({ to: e.b, g: e.g, sea: e.sea, e }); nb[e.b].push({ to: e.a, g: e.g, sea: e.sea, e }); }

  // which river each place drinks from
  for (const s of sites) {
    let best = -1, bd = 1e9;
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const x = s.gx + dx, y = s.gy + dy; if (x < 0 || y < 0 || x >= G || y >= G) continue; const c = y * G + x; if (riverId[c] >= 0) { const d = dx * dx + dy * dy - log(flow[c]); if (d < bd) { bd = d; best = riverId[c]; } } }
    s.river = best;
  }
  const named = rivers.filter((r) => r.len > 26).slice(0, 18);
  for (const r of rivers) r.named = false;
  for (const r of named) { r.named = true; r.towns = []; }
  // every village whose land a named river runs through knows its name
  for (const s of sites) s.rivers = [];
  for (const r of named) { let prev = -1; for (const c of r.cells) { const o = owner[c]; if (o >= 0 && o !== prev && !r.towns.includes(o)) { r.towns.push(o); sites[o].rivers.push(r.id); } prev = o; } }
  // market towns pull harder
  for (const s of sites) {
    const deg = nb[s.i].reduce((q, e) => q + e.g, 0);
    s.size = 0.5 + 0.22 * deg + (s.river >= 0 ? 0.35 * log(Math.max(10, rivers[s.river].flow / 100)) / 2.302585092994046 : 0) + (s.coast ? 0.2 : 0) + 0.5 * rng.next();
  }
  return { seed, H, land, flow, down, owner, sites, edges, nb, rivers, riverId, isRiver, coastDist };
}

function distTo(land, val) {
  const D = new Float32Array(G * G).fill(1e9), q = [];
  for (let i = 0; i < D.length; i++) if (land[i] === val) { D[i] = 0; q.push(i); }
  let h = 0;
  while (h < q.length) { const c = q[h++], x = c % G, y = (c / G) | 0; for (let k = 0; k < 4; k++) { const nx = x + N8[k][0], ny = y + N8[k][1]; if (nx < 0 || ny < 0 || nx >= G || ny >= G) continue; const d = ny * G + nx; if (D[d] > D[c] + 1) { D[d] = D[c] + 1; q.push(d); } } }
  return D;
}
