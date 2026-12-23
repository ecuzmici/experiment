// Finds a word that five places inherited, and can run any guess through the same 4,000 years.
import { Rng } from './rng.js';
import { CONCEPTS, NC } from './lexicon.js';
import { LAW, applyLaw } from './laws.js';
import { repair, isV, isC, wordDist, vowelCount, plain, plainSeg } from './phon.js';
import { at, TICKS } from './history.js';
import { lineage, langOf, placeName } from './story.js';

const same = (a, b) => a.s.length === b.s.length && a.s.every((g, i) => g === b.s[i]);
// two kinds of r look alike on the page, so they count as alike in the puzzle
const alike = (a, b) => a.s.length === b.s.length && a.s.every((g, i) => g === b.s[i] || plainSeg(g) === plainSeg(b.s[i]));
// a word that came down with nothing but sound changes, no borrowing or swapping
function pure(n, c) { while (n && n.k === 'law') n = n.p; return n && n.k === 'root' && n.c === c; }

export function stressed(W, s) {
  const vs = []; s.forEach((g, i) => { if (isV(g)) vs.push(i); });
  if (!vs.length) return null;
  return { s, x: W.proto.stress === 'first' || vs.length < 2 ? vs[0] : vs[vs.length - 2] };
}
// the sound changes a place went through, in order, with dates
export function pathOf(W, i) { const L = lineage(W, i, TICKS); return at(W.V[i], TICKS).laws.map((e) => ({ e, t: L.seen.has(e) ? L.seen.get(e).t : e.t })); }
export function forward(path, w) {
  const steps = [{ w, t: 0 }]; let x = w;
  for (const { e, t } of path) { const y = applyLaw(LAW[e.law], x); if (y !== x) { x = y; steps.push({ w: x, e, t }); } }
  return { w: x, steps };
}

export function makeRiddle(W, seed) {
  const r = new Rng('riddle', seed), V = W.V, now = V.map((v) => at(v, TICKS)), cen = W.census.get(TICKS);
  const options = [];
  for (let c = 0; c < NC; c++) {
    const root = W.protoLex[c]; if (!root) continue;
    const len = root.w.s.length, nv = vowelCount(root.w); if (len < 4 || len > 6 || nv < 2 || nv > 3) continue;
    const ok = []; now.forEach((s, i) => { if (s && s.lex[c] && pure(s.lex[c], c)) ok.push(i); });
    if (ok.length < 12) continue;
    // greedy: five places, five languages, forms as different as possible
    let best = null;
    for (let tr = 0; tr < 14; tr++) {
      const pick = [r.pick(ok)];
      while (pick.length < 5) {
        let b = -1, bs = -1;
        for (const i of ok) {
          if (pick.some((p) => alike(now[p].lex[c].w, now[i].lex[c].w))) continue;
          let d = 1; for (const p of pick) d = Math.min(d, wordDist(now[p].lex[c].w, now[i].lex[c].w));
          const sc = d + (pick.some((p) => cen.of[p] === cen.of[i]) ? 0 : 0.35) + 0.12 * r.next();
          if (sc > bs) { bs = sc; b = i; }
        }
        if (b < 0) break; pick.push(b);
      }
      if (pick.length < 5) continue;
      const ds = pick.map((i) => wordDist(root.w, now[i].lex[c].w));
      if (ds.some((d) => d < 0.06) || pick.some((i) => alike(root.w, now[i].lex[c].w))) continue;                      // nobody gets the answer for free
      const mean = ds.reduce((a, b) => a + b, 0) / 5, short = pick.filter((i) => now[i].lex[c].w.s.length < 3).length;
      const score = -Math.abs(mean - 0.36) * 2 - short * 0.3 + new Set(pick.map((i) => cen.of[i])).size * 0.12;
      if (!best || score > best.score) best = { c, pick, score, mean };
    }
    if (best) options.push(best);
  }
  options.sort((a, b) => b.score - a.score);
  for (const o of options.slice(0, 14)) {
    const paths = o.pick.map((i) => pathOf(W, i)), root = W.protoLex[o.c].w, goal = o.pick.map((i) => now[i].lex[o.c].w);
    if (!paths.every((p, k) => same(forward(p, root).w, goal[k]))) continue; // must replay exactly
    o.paths = paths; o.goal = goal; o.root = root;
    o.twins = twins(W, o);
    if (o.twins.length > 3) continue;
    return finish(W, o);
  }
  const o = options.find((q) => q.goal) || null;
  return o ? finish(W, o) : null;
}
function finish(W, o) {
  o.places = o.pick.map((i) => ({ i, name: placeName(W, i), lang: langOf(W, i, TICKS).name }));
  o.gloss = CONCEPTS[o.c].gloss; o.id = CONCEPTS[o.c].id; o.keys = keysOf(W); return o;
}
export function keysOf(W) {
  const cons = new Set(), vow = new Set();
  for (const n of W.protoLex) if (n) for (const g of n.w.s) (isV(g) ? vow : cons).add(g);
  const oc = ['p', 'b', 't', 'd', 'k', 'g', 'kʷ', 'gʷ', 'ʔ', 'm', 'n', 'ŋ', 's', 'ʃ', 'h', 'l', 'r', 'w', 'j'], ov = ['i', 'e', 'a', 'o', 'u', 'iː', 'eː', 'aː', 'oː', 'uː'];
  return { cons: oc.filter((g) => cons.has(g)), vow: ov.filter((g) => vow.has(g)) };
}
// other old words, one sound away, that would have ended up exactly the same
function twins(W, o) {
  const K = keysOf(W), all = [...K.cons, ...K.vow], out = [], s = o.root.s;
  for (let i = 0; i < s.length; i++) for (const g of all) {
    if (g === s[i] || isV(g) !== isV(s[i])) continue;
    const q = s.slice(); q[i] = g; const w = stressed(W, q); if (!w || repair(w) !== w && !same(repair(w), w)) continue;
    if (o.paths.every((p, k) => alike(forward(p, w).w, o.goal[k]))) out.push(w);
  }
  return out;
}
export function judge(o, w) { return o.paths.map((p, k) => { const f = forward(p, w); return { got: f.w, steps: f.steps, ok: alike(f.w, o.goal[k]) }; }); }
// another inherited word the five share, given away as a clue
export function clue(W, o, n) {
  const now = o.pick.map((i) => at(W.V[i], TICKS)), want = new Set(o.root.s), list = [];
  for (let c = 0; c < NC; c++) {
    if (c === o.c || !W.protoLex[c]) continue; if (!now.every((s) => s.lex[c] && pure(s.lex[c], c))) continue;
    const root = W.protoLex[c].w, share = new Set(root.s.filter((g) => want.has(g))).size, hit = root.s.reduce((a, g, i) => a + (g === o.root.s[i] ? 1 : 0), 0);
    list.push([share + hit * 0.7 - root.s.length * 0.1, c]);
  }
  list.sort((a, b) => b[0] - a[0]); const q = list[n]; if (!q) return null;
  return { c: q[1], gloss: CONCEPTS[q[1]].gloss, root: W.protoLex[q[1]].w, forms: now.map((s) => s.lex[q[1]].w) };
}
export { same, plain };
