// Puts a sheet together: land, history, colours, and which villages count as one language.
import { makeLand } from './land.js';
import { historySteps, lexDist, lexMatrix, at, TICKS, STEP } from './history.js';
import { CI, CONCEPTS } from './lexicon.js';
import { nameOf, plain } from './phon.js';
import { hash } from './rng.js';

export const SLICE = 10; // ticks between language censuses

export function* buildWorld(seed) {
  yield { stage: 'land', f: 0 };
  const land = makeLand(seed);
  yield { stage: 'land', f: 1, land };
  const g = historySteps(seed, land);
  let H;
  for (;;) { const r = g.next(); if (r.done) { H = r.value; break; } yield { stage: 'history', f: r.value / TICKS, tick: r.value }; }
  const W = { seed, land, H, V: H.V, events: H.events, proto: H.proto, protoLex: H.protoLex, older: H.older, home: H.home };
  colour(W);
  W.census = new Map();
  W.census.set(TICKS, census(W, TICKS));
  yield { stage: 'ready', f: 1, W };
  // the older censuses can be taken while someone is already looking at the map
  const all = new Map(); 
  for (let t = 0; t <= TICKS; t += SLICE) { const c = t === TICKS ? W.census.get(TICKS) : census(W, t); all.set(t, c); W.census.set(t, c); yield { stage: 'census', f: t / TICKS, t }; }
  W.census = all;
  linkCensus(W);
  W.dead = theDead(W);
  W.done = true;
  return W;
}
export function buildWorldSync(seed) { const g = buildWorld(seed); for (;;) { const r = g.next(); if (r.done) return r.value; } }

// ---------------------------------------------------------------- colour
// A village's colour is the sum of the sound changes it has been through. Each change
// nudges the hue one way; the directions come from a principal-components fit, so
// places with a shared past share a colour and at year 0 there is only one.
function colour(W) {
  const V = W.V, N = V.length, ev = W.events.filter((e) => e.type === 'law');
  const col = new Map(ev.map((e, i) => [e, i])), E = ev.length;
  const wt = new Float64Array(E);
  for (const v of V) for (const s of v.tl) if (s.e.type === 'law') wt[col.get(s.e)] = Math.max(wt[col.get(s.e)], Math.sqrt(s.changed));
  const M = V.map((v) => { const r = new Float64Array(E); for (const e of v.laws) r[col.get(e)] = wt[col.get(e)]; return r; });
  const mean = new Float64Array(E); for (const r of M) for (let j = 0; j < E; j++) mean[j] += r[j] / N;
  const X = M.map((r) => r.map((x, j) => x - mean[j]));
  const comps = [];
  for (let k = 0; k < 3; k++) {
    let a = new Float64Array(E); for (let j = 0; j < E; j++) a[j] = ((hash(W.seed, k, j) % 1000) / 500 - 1);
    for (let it = 0; it < 34; it++) {
      for (const c of comps) { let d = 0; for (let j = 0; j < E; j++) d += a[j] * c[j]; for (let j = 0; j < E; j++) a[j] -= d * c[j]; }
      const b = new Float64Array(E);
      for (const r of X) { let d = 0; for (let j = 0; j < E; j++) d += r[j] * a[j]; for (let j = 0; j < E; j++) b[j] += d * r[j]; }
      let n = 0; for (let j = 0; j < E; j++) n += b[j] * b[j]; n = Math.sqrt(n) || 1; for (let j = 0; j < E; j++) a[j] = b[j] / n;
    }
    comps.push(a);
  }
  // scale each axis so most villages use the whole range
  const scale = comps.map((c) => { const p = X.map((r) => Math.abs(r.reduce((s, x, j) => s + x * c[j], 0))).sort((a, b) => a - b); return 1 / (p[Math.floor(N * 0.8)] || 1); });
  const off = comps.map((c, k) => -mean.reduce((s, x, j) => s + x * c[j], 0) * scale[k]);
  ev.forEach((e, i) => { e.vec = comps.map((c, k) => c[i] * wt[i] * scale[k]); });
  W.colourOff = off;
  for (const v of V) for (const s of v.tl) {
    const p = off.slice(); for (const e of s.laws) for (let k = 0; k < 3; k++) p[k] += e.vec[k];
    s.xyz = p; s.rgb = toColour(p);
  }
}
const sq = (x) => Math.tanh(x * 0.9);
export function toColour([x, y, z]) {
  // survey-sheet pastels: fixed lightness band, hue and strength from the first two axes
  const a = sq(x) * 0.092, b = sq(y) * 0.098 + 0.014, L = 0.85 + 0.045 * sq(z) + 0.03 * sq(y);
  return oklab(L, a, b);
}
export function oklab(L, a, b) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const f = (c) => { c = Math.max(0, Math.min(1, c)); return Math.round(255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055)); };
  return [f(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s), f(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s), f(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s)];
}

// ---------------------------------------------------------------- languages
// Average-linkage clustering on how different the everyday words are.
const LIMIT = 0.36;
const ENDONYM = ['people', 'people', 'speech', 'tongue', 'word', 'good', 'friend', 'father', 'earth', 'river', 'mountain', 'forest', 'sea', 'valley', 'old'];
function census(W, t) {
  const st = W.V.map((v) => at(v, t)), groups = new Map();
  st.forEach((s, i) => { if (!s) return; const k = s.lex.id; if (!groups.has(k)) groups.set(k, { lex: s.lex, m: [] }); groups.get(k).m.push(i); });
  let cl = [...groups.values()].map((g) => ({ m: g.m, n: g.m.length }));
  const reps = [...groups.values()].map((g) => g.lex), n = cl.length;
  const D = lexMatrix(reps);
  const alive = Array.from({ length: n }, (_, i) => i);
  for (;;) {
    let b = LIMIT, bi = -1, bj = -1;
    for (let x = 0; x < alive.length; x++) for (let y = x + 1; y < alive.length; y++) { const d = D[alive[x]][alive[y]]; if (d < b) { b = d; bi = x; bj = y; } }
    if (bi < 0) break;
    const i = alive[bi], j = alive[bj], ni = cl[i].n, nj = cl[j].n;
    for (const k of alive) if (k !== i && k !== j) D[i][k] = D[k][i] = (D[i][k] * ni + D[j][k] * nj) / (ni + nj);
    cl[i] = { m: cl[i].m.concat(cl[j].m), n: ni + nj }; alive.splice(bj, 1);
  }
  const langs = alive.map((i) => cl[i]).sort((a, b) => b.n - a.n), of = new Int16Array(W.V.length).fill(-1), names = new Set();
  langs.forEach((l, k) => {
    l.i = k; for (const m of l.m) of[m] = k;
    l.seat = l.m.reduce((a, b) => (W.land.sites[b].size > W.land.sites[a].size ? b : a));
  });
  for (const l of langs) {
    const s = st[l.seat];
    for (let q = 0; q < 24 && !l.name; q++) {
      const c = ENDONYM[(hash(W.seed, 'endo', l.seat) + q * 7) % ENDONYM.length], w = s.lex[CI[c]];
      if (!w || w.w.s.length < 3) continue;
      const nm = nameOf(w.w); if (names.has(nm)) continue;
      names.add(nm); l.name = nm; l.nameNode = w; l.nameConcept = c;
    }
    if (!l.name) { l.name = nameOf(s.name.w); l.nameConcept = null; l.nameNode = s.name; }
  }
  return { t, langs, of };
}
function linkCensus(W) {
  let prev = null;
  for (const [, c] of W.census) {
    if (prev) for (const l of c.langs) {
      const n = new Map();
      for (const m of l.m) { const p = originAt(W, m, c.t, prev.t); const k = p < 0 ? -1 : prev.of[p]; if (k >= 0) n.set(k, (n.get(k) || 0) + 1); }
      let b = -1, bn = 0; for (const [k, q] of n) if (q > bn) { bn = q; b = k; }
      l.parent = b;
    }
    prev = c;
  }
}
// where was the speech that is now in village m, at an earlier tick
export function originAt(W, m, t, t0) {
  let cur = m, T = t;
  for (let guard = 0; guard < 200; guard++) {
    const v = W.V[cur];
    let jump = null;
    for (let k = v.tl.length - 1; k >= 0; k--) { const s = v.tl[k]; if (s.t > T) continue; if (s.t <= t0) break; if (s.e.type === 'spread' && s.via !== undefined) { jump = [s.via, s.t - 1]; break; } if (s.e.type === 'found' && s.from !== undefined) { jump = [s.from, s.t]; break; } }
    if (!jump) return v.born <= t0 ? cur : -1;
    cur = jump[0]; T = Math.min(T - 1, jump[1]); if (T < t0) return cur;
  }
  return cur;
}
// languages whose last village changed its speech
function theDead(W) {
  const dead = [];
  for (const e of W.events) {
    if (e.type !== 'spread') continue;
    const lost = [...e.got.keys()].filter((i) => W.V[i].tl.some((s) => s.e === e && s.via !== undefined));
    if (!lost.length) continue;
    const t0 = Math.floor(e.t / SLICE) * SLICE, c = W.census.get(t0);
    const by = new Map(); for (const i of lost) { const k = c.of[i]; if (k >= 0) { if (!by.has(k)) by.set(k, []); by.get(k).push(i); } }
    for (const [k, list] of by) {
      const L = c.langs[k], survivors = L.m.filter((i) => !list.includes(i) && !W.V[i].tl.some((s) => s.e.type === 'spread' && s.via !== undefined && s.t >= t0));
      if (survivors.length) continue;
      const lastOne = L.m.map((i) => [Math.max(0, ...W.V[i].tl.filter((s) => s.e.type === 'spread' && s.via !== undefined && s.t >= t0).map((s) => s.t)), i]).sort((a, b) => b[0] - a[0])[0];
      if (!dead.some((d) => d.name === L.name)) dead.push({ name: L.name, e, villages: L.m, t: lastOne[0], last: lastOne[1], lang: L, at: t0 });
    }
  }
  return dead;
}
export const year = (t) => t * STEP;
export { at, lexDist, TICKS, STEP, CONCEPTS, CI, nameOf, plain };
