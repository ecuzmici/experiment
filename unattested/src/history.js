// Four thousand years. People settle a valley at a time, carry their speech with them,
// and then keep changing it: a habit starts in one place and spreads until it meets
// a mountain, a border, or indifference.
import { Rng } from './rng.js';
import { pow, hypot } from './dmath.js';
import { LAWS, LAW, applyLaw } from './laws.js';
import { CONCEPTS, CI, NC, SHIFTS, COMPOUNDS, CULTURAL, NAME_MODS } from './lexicon.js';
import { repair, isV, isC, vi, vowelCount, wordDist, adapt, key, plain, segDist } from './phon.js';

export const YEARS = 4000, STEP = 20, TICKS = YEARS / STEP;

let nid = 0, lid = 0;
const node = (w, k, p, e, extra) => Object.assign({ id: nid++, w, k, p, e }, extra);
const mkLex = (a) => { a.id = lid++; return a; };

// ---------------------------------------------------------------- the first language
export function makeProto(seed) {
  const r = new Rng('proto', seed);
  const cons = [['t', 10], ['k', 9], ['n', 8], ['m', 7], ['s', 8], ['r', 7], ['l', 6.5], ['p', 6]];
  const add = (c, w, p) => { if (r.chance(p)) cons.push([c, w * r.range(0.6, 1.3)]); };
  const voiced = r.chance(0.8);
  if (voiced) { add('d', 5, 1); add('b', 4.5, 0.9); add('g', 4, 0.85); }
  add('w', 4.5, 0.92); add('j', 3.5, 0.75); add('h', 3.5, 0.5);
  const lv = r.chance(0.5); if (lv) { add('kʷ', 3.2, 1); if (voiced) add('gʷ', 2, 0.6); }
  add('ʃ', 2.5, 0.22); add('ʔ', 2, 0.15);
  const five = r.chance(0.85), long = r.chance(0.55);
  const vows = five ? [['a', 10], ['i', 7], ['u', 6], ['e', 7], ['o', 6.5]] : [['a', 10], ['i', 8], ['u', 7.5]];
  const codas = [['n', 5], ['r', 4], ['s', 3.5], ['l', 3], ['m', 2], ['t', 1.5], ['k', 1.5]];
  const stress = r.chance(0.6) ? 'first' : 'penult';
  const shapes = [['CVCV', 9 * r.range(0.5, 1.4)], ['CVCCV', 6 * r.range(0.4, 1.6)], ['CVCVC', 4 * r.range(0.3, 1.6)], ['CVC', 2.5 * r.range(0.3, 1.6)], ['CLVCV', 2.4 * r.range(0, 1.6)], ['VCV', 1.6], ['VCCV', 1.2], ['CV', 0.5], ['sCVCV', 1.5 * r.range(0, 1.5)], ['CVCVCV', 1.4 * r.range(0.2, 1.4)]];
  const vowel = (st) => { const v = r.weighted(vows); return long && st && r.chance(0.24) ? v + 'ː' : v; };
  const C = (not) => { let c; do c = r.weighted(cons); while (c === not); return c; };
  const cluster = () => {
    const obs = cons.filter(([c]) => 'ptkbdg'.includes(c));
    const t = r.next();
    if (t < 0.36) { const o = r.weighted(obs); return [({ p: 'm', b: 'm', k: 'ŋ', g: 'ŋ' })[o] || 'n', o]; }
    if (t < 0.62) return [r.chance(0.55) ? 'r' : 'l', r.weighted(cons.filter(([c]) => 'ptkbdgmns'.includes(c)))];
    if (t < 0.78) return ['s', r.pick(['t', 'k', 'p'])];
    if (t < 0.9) return r.pick([['k', 't'], ['p', 't'], ['t', 'r'], ['k', 'l']]);
    const g = r.pick(['t', 'k', 'p', 'l', 'n', 's']); return [g, g];
  };
  // each kind of word tends to wear the same ending
  const E = [['a'], ['u'], ['i'], ['e'], ['o'], ['a', 's'], ['u', 's'], ['a', 'n'], ['i', 's'], ['u', 'm'], ['a', 'r'], ['e', 'n']].filter((e) => five || !['e', 'o'].includes(e[0]));
  const ends = r.shuffle(E);
  const ending = { n: [ends[0], ends[1], ends[2], ends[3]], b: [ends[1], ends[4 % ends.length], ends[0]], v: [r.pick([['a', 't', 'i'], ['e', 't', 'i'], ['i', 't', 'a'], ['a', 'r'], ['a', 'n'], ['a'], ['i']].filter((e) => five || !e.includes('e')))], a: [ends[2], ends[5 % ends.length]], q: [null], t: [ends[0], ends[3]], k: [r.pick([['e', 'r'], ['a'], ['a', 'r'], ['u']].filter((e) => five || e[0] !== 'e')), ends[1]] };
  const words = [], used = [];
  const build = (cls, i) => {
    let s = [];
    const id = CONCEPTS[i].id;
    if (id === 'mother') s = ['m', vowel(true), r.pick(['m', 't', 'n'])];
    else if (id === 'father') s = [r.pick(voiced ? ['p', 't', 'd', 'b'] : ['p', 't']), vowel(true), r.pick(['p', 't'])];
    else if (id === 'butterfly') { const c = r.pick(['p', 'l', 'k', 't', 'm']), v = r.weighted(vows), d = r.pick(['l', 'r', 'p', 'n']); s = [c, v, d, c === 'l' ? 'p' : c, v, d]; }
    else {
      const sh = r.weighted(shapes);
      if (sh === 'CVCV' || sh === 'CVC' || sh === 'CV') { s = [C('ŋ'), vowel(true)]; if (sh !== 'CV') s.push(C()); }
      else if (sh === 'CVCCV') s = [C(), vowel(false), ...cluster()];
      else if (sh === 'CVCVC') s = [C(), vowel(true), C(), r.weighted(vows), r.weighted(codas)];
      else if (sh === 'CLVCV') s = [r.pick(voiced ? ['p', 't', 'k', 'b', 'd', 'g'] : ['p', 't', 'k']), r.pick(['r', 'r', 'l']), vowel(true), C()];
      else if (sh === 'VCV') s = [vowel(true), C()];
      else if (sh === 'VCCV') s = [vowel(false), ...cluster()];
      else if (sh === 'sCVCV') s = ['s', r.pick(['t', 'k', 'p', 'n', 'l']), vowel(true), C()];
      else s = [C(), r.weighted(vows), C(), vowel(true), C()];
    }
    const isEnd = isC(s[s.length - 1]);
    const e = r.pick(ending[cls]);
    if (e && isEnd && !(isC(s[s.length - 1]) && isC(s[s.length - 2]) && false)) s = s.concat(e);
    else if (!e && isC(s[s.length - 1]) && isC(s[s.length - 2])) s.push(r.weighted(vows));
    if (s[0] === 't' && s[1] === 'l') s[0] = 'k';
    if (s[0] === 'd' && s[1] === 'l') s[0] = 'g';
    const vs = []; s.forEach((g, k) => { if (isV(g)) vs.push(k); });
    const x = stress === 'first' || vs.length < 2 ? vs[0] : vs[vs.length - 2];
    return repair({ s, x });
  };
  for (let i = 0; i < NC; i++) {
    let w;
    for (let tries = 0; tries < 60; tries++) {
      w = build(CONCEPTS[i].cls, i);
      if (w.s.length > 7 || w.s.length < 3) continue;
      if (used.every((u) => wordDist(u, w) > 0.17)) break;
    }
    used.push(w); words.push(w);
  }
  return { words, stress, modFirst: r.chance(0.55), order: r.pick(['SOV', 'SOV', 'SVO', 'VSO']), cons: cons.map((c) => c[0]), vows: vows.map((v) => v[0]), long };
}

// ---------------------------------------------------------------- the people who were here before
// Only their rivers are left. The names were not random to them.
export function olderNames(seed, land) {
  const r = new Rng('older', seed);
  const C1 = ['z', 'v', 'd', 'n', 'l', 'g', 'm', 'r', 'ʃ', 'b', 's', 'ts'], V1 = ['a', 'e', 'o', 'u', 'i'];
  const syl = () => [r.pick(C1), r.pick(V1)];
  const water = [r.pick(V1.slice(0, 4)), r.pick(['n', 'r', 'v', 'ʃ', 'l']), r.pick(['a', 'e', 'a'])];
  let trib; do trib = [r.pick(V1.slice(0, 4)), r.pick(['n', 'r', 'v', 'ʃ', 'l', 's']), r.pick(['a', 'i', 'e'])]; while (trib[1] === water[1]);
  const high = [r.pick(['z', 'v', 'g', 'n']), r.pick(['a', 'o', 'u'])];
  const bodies = new Set(), out = {};
  for (const riv of land.rivers) {
    if (!riv.named) continue;
    let s, k;
    const src = riv.cells[riv.cells.length - 1], hi = land.H[src] > 0.5;
    do { s = [...syl(), r.pick(C1)]; if (r.chance(0.3)) s = [r.pick(V1), r.pick(C1)]; k = s.join(''); } while (bodies.has(k) || s[0] === s[2]);
    bodies.add(k);
    const full = (hi ? [...high, ...(isC(s[0]) ? [] : ['r'])] : []).concat(s, riv.parent < 0 ? water : trib);
    const vs = []; full.forEach((g, i) => { if (isV(g)) vs.push(i); });
    out[riv.id] = node(repair({ s: full, x: vs[vs.length - 2] }), 'older', null, null, { river: riv.id });
  }
  const sea = repair({ s: [r.pick(C1), r.pick(V1), r.pick(C1), r.pick(V1)], x: 1 });
  return { rivers: out, sea: node(sea, 'older', null, null), water, trib, high };
}

// ---------------------------------------------------------------- comparing
const CORE = ['water', 'fire', 'stone', 'sun', 'moon', 'star', 'rain', 'mountain', 'tree', 'leaf', 'fish', 'dog', 'mother', 'name', 'tongue', 'eye', 'ear', 'tooth', 'hand', 'foot', 'heart', 'bone', 'two', 'three', 'new', 'white', 'long', 'night', 'year', 'eat', 'see', 'give', 'die', 'house', 'head', 'good'].map((c) => CI[c]);
function nodeDist(a, b) {
  if (a === b) return 0;
  if (!a || !b) return 1;
  if (a.ety !== b.ety) return 0.92;
  return Math.min(1, wordDist(a.w, b.w) * 1.45);
}
// all pairs at once: many villages share a word, so compare each distinct pair of words only once
export function lexMatrix(lexes) {
  const n = lexes.length, D = Array.from({ length: n }, () => new Float32Array(n)), ix = new Int32Array(n);
  for (const c of CORE) {
    const idx = new Map(), uniq = [];
    for (let i = 0; i < n; i++) { const x = lexes[i][c], k = x ? key(x.w) + x.ety : '-'; let q = idx.get(k); if (q === undefined) { q = uniq.length; uniq.push(x); idx.set(k, q); } ix[i] = q; }
    const u = uniq.length, M = new Float32Array(u * u);
    for (let i = 0; i < u; i++) for (let j = i + 1; j < u; j++) M[i * u + j] = M[j * u + i] = nodeDist(uniq[i], uniq[j]);
    for (let i = 0; i < n; i++) { const row = D[i], o = ix[i] * u; for (let j = 0; j < n; j++) row[j] += M[o + ix[j]]; }
  }
  for (const r of D) for (let j = 0; j < n; j++) r[j] /= CORE.length;
  return D;
}
export function lexDist(a, b) {
  if (a === b) return 0;
  if (a.id > b.id) { const x = a; a = b; b = x; }
  const m = a.far || (a.far = new Map());
  let d = m.get(b.id);
  if (d === undefined) { d = 0; for (let i = 0; i < CORE.length; i++) { const c = CORE[i], x = a[c], y = b[c]; if (x !== y) d += nodeDist(x, y); } d /= CORE.length; m.set(b.id, d); }
  return d;
}
export function resetCaches() { nid = 0; lid = 0; }

function inventory(lex) {
  if (lex.inv) return lex.inv;
  const n = new Map();
  for (const x of lex) if (x) for (const g of x.w.s) n.set(g, (n.get(g) || 0) + 1);
  const inv = new Set(); for (const [g, k] of n) if (k > 1) inv.add(g);
  return (lex.inv = inv);
}

// two words said as one
function join(a, b, trim) {
  let A = a, B = b;
  if (trim && vowelCount(A) > 1 && isV(A.s[A.s.length - 1]) && A.x !== A.s.length - 1 && isC(A.s[A.s.length - 2]) && !isC(A.s[A.s.length - 3])) A = { s: A.s.slice(0, -1), x: A.x };
  let w = repair({ s: A.s.concat(B.s), x: A.x });
  for (let k = 0; k < 3 && vowelCount(w) > 3; k++) { const q = applyLaw(LAW.syncope, w); if (q === w) break; w = q; }
  if (vowelCount(w) > 3) w = applyLaw(LAW.apocope, w);
  return w;
}
const stem = (w) => { // the first half of a name loses its ending: Old-town, not Olda-towna
  let s = w.s.slice();
  if (vowelCount(w) > 1) { let k = s.length - 1; if (isC(s[k]) && isV(s[k - 1]) && k - 1 !== w.x) k--; if (isV(s[k]) && k !== w.x && k >= 2) s = s.slice(0, k); }
  return { s, x: Math.min(w.x, s.length - 1) };
};
function wear(w) { // a name said every day wears faster than other words
  if (w.s.length < 7 && vowelCount(w) < 4) return w;
  const s = w.s, n = s.length;
  if (isV(s[n - 1]) && n - 1 !== w.x) return repair({ s: s.slice(0, -1), x: w.x });
  for (let i = n - 2; i > 0; i--) if (isV(s[i]) && i !== w.x && !vi(s[i]).long && isC(s[i - 1]) && isC(s[i + 1]) && !isC(s[i + 2])) { const q = repair({ s: s.filter((_, k) => k !== i), x: i < w.x ? w.x - 1 : w.x }); if (q.s.length < n && vowelCount(q) > 1) return q; }
  if (isC(s[n - 1]) && isV(s[n - 2]) && n - 2 !== w.x) return repair({ s: s.slice(0, -2), x: w.x });
  return w;
}
const clip = (w) => { // the light form of "small", used as an ending
  const s = w.s.filter((g) => g !== 'ʔ'); let n = 0; const o = [];
  for (const g of s) { o.push(isV(g) ? g[0] : g); if (isV(g)) n++; if (n === 2 || o.length >= 4) break; }
  if (o.length > 3 && isV(o[o.length - 1]) && n > 1) o.pop();
  const x = o.findIndex(isV); return { s: o, x };
};

// ---------------------------------------------------------------- the run
export function* historySteps(seed, land) {
  resetCaches();
  const rng = new Rng('history', seed);
  const proto = makeProto(seed);
  const older = olderNames(seed, land);
  const { sites, nb } = land, N = sites.length;
  const events = [];
  const protoLex = mkLex(proto.words.map((w, i) => (CONCEPTS[i].id === 'sea' ? null : node(w, 'root', null, null, { ety: 'r' + i, c: i }))));
  protoLex.homeless = 0;

  const V = sites.map((s) => ({ i: s.i, lex: null, name: null, rivers: {}, tl: [], laws: [], had: [], born: -1, from: -1, order: proto.order, spread: null }));
  const settled = [];
  const push = (v, t, e, extra) => { v.tl.push(Object.assign({ t, e, lex: v.lex, name: v.name, rivers: v.rivers, order: v.order, laws: v.laws }, extra)); };

  const lexical = (u, c, n, e) => { const L = u.lex.slice(); L[c] = n; mkLex(L); L.lawCount = u.lex.lawCount; u.lex = L; };

  // --- naming
  const usedNames = new Set();
  function christen(v, t) {
    const s = sites[v.i], opts = [];
    if (s.river >= 0) opts.push(['ford', 4], ['river', 1.5], ['shore', 1.5], ['spring', 1]);
    if (s.coast) opts.push(['boat', 2], ['shore', 3], ['fish', 1.2], ...(v.lex[CI.sea] ? [['sea', 3]] : []));
    if (s.h > 0.34) opts.push(['mountain', 2], ['stone', 2], ['valley', 2.5], ['hill', 2]); else opts.push(['hill', 1.6], ['field', 2.4], ['valley', 1]);
    opts.push(['town', 2], ['house', 1.6], ['forest', 1.7], ['tree', 1], ['road', 0.8], ['hearth', 0.8], ['gathering', 0.8]);
    for (let k = 0; k < 40; k++) {
      const h = rng.weighted(opts), m = rng.pick(NAME_MODS);
      if (h === m || usedNames.has(m + h)) continue;
      if (k < 25 && [...usedNames].filter((q) => q.startsWith(m)).length > N / NAME_MODS.length + 3) continue;
      usedNames.add(m + h);
      const a = v.lex[CI[m]], b = v.lex[CI[h]]; if (!a || !b) continue;
      let w = proto.modFirst ? join(stem(a.w), b.w, true) : join(stem(b.w), a.w, true);
      if (w.s.length > 8) w = wear(w);
      return node(w, 'name', proto.modFirst ? [a, b] : [b, a], null, { mod: m, head: h, t });
    }
    return node(v.lex[CI.town].w, 'name', [v.lex[CI.town]], null, { head: 'town', t });
  }
  function learnRivers(v) {
    const out = {};
    for (const rid of sites[v.i].rivers) {
      const near = land.rivers[rid].towns.filter((o) => V[o].lex && V[o].rivers[rid]).map((o) => [hypot(sites[o].x - sites[v.i].x, sites[o].y - sites[v.i].y), o]).sort((a, b) => a[0] - b[0])[0];
      if (near) { const src = V[near[1]].rivers[rid]; out[rid] = lexDist(V[near[1]].lex, v.lex) === 0 ? src : node(adapt(src.w, inventory(v.lex)), 'heard', src, null, { river: rid, from: near[1] }); }
      else out[rid] = node(adapt(older.rivers[rid].w, inventory(v.lex)), 'heard', older.rivers[rid], null, { river: rid });
    }
    return out;
  }
  function meetSea(v, t) {
    if (v.lex[CI.sea] || !sites[v.i].coast) return;
    // a neighbour may already have a word
    let e, n;
    const r = rng.next();
    if (r < 0.34 && v.lex[CI.salt]) { e = { type: 'word', how: 'shift', c: CI.sea, src: CI.salt, real: SHIFTS.find((q) => q[0] === 'sea')[2] }; n = node(v.lex[CI.salt].w, 'shift', v.lex[CI.salt], e, { c: CI.sea, from: CI.salt, ety: v.lex[CI.salt].ety }); }
    else if (r < 0.62) { const m = rng.pick(['long', 'cold', 'old', 'green']); e = { type: 'word', how: 'compound', c: CI.sea, a: CI[m], b: CI.water }; n = node(proto.modFirst ? join(stem(v.lex[CI[m]].w), v.lex[CI.water].w, true) : join(stem(v.lex[CI.water].w), v.lex[CI[m]].w, true), 'compound', proto.modFirst ? [v.lex[CI[m]], v.lex[CI.water]] : [v.lex[CI.water], v.lex[CI[m]]], e, { c: CI.sea, ety: 'c' + events.length }); }
    else { e = { type: 'word', how: 'older', c: CI.sea }; n = node(adapt(older.sea.w, inventory(v.lex)), 'older', older.sea, e, { c: CI.sea, ety: 'older' }); }
    register(e, v, t, 0.9, 40); e.firstSea = true;
    lexical(v, CI.sea, n, e); v.had = v.had.concat(e);
    push(v, t, e);
  }

  // --- events
  const live = [];
  function register(e, v, t, vig, life) {
    e.id = events.length; e.t = t; e.v = v.i; e.vig = vig; e.life = life; e.got = new Map([[v.i, t]]); e.cache = new Map(); e.front = [v.i]; e.tried = 0;
    events.push(e); live.push(e); return e;
  }
  function applyLawTo(u, e, t) {
    const law = LAW[e.law];
    let L = e.cache.get(u.lex), changed = 0;
    if (!L) {
      const src = u.lex;
      L = src.slice();
      for (let c = 0; c < NC; c++) { const n = src[c]; if (!n) continue; const w = applyLaw(law, n.w); if (w !== n.w) { let m = e.cache.get(n); if (!m) { m = node(w, 'law', n, e, { c: n.c, ety: n.ety }); e.cache.set(n, m); } L[c] = m; changed++; } }
      mkLex(L); L.changed = changed; e.cache.set(src, L);
    } else changed = L.changed;
    if (!changed) return false;
    u.lex = L;
    const nm = applyLaw(law, u.name.w); if (nm !== u.name.w) u.name = node(nm, 'law', u.name, e);
    let R = u.rivers, rc = false;
    for (const id in R) { const q = applyLaw(law, R[id].w); if (q !== R[id].w) { if (!rc) { R = { ...R }; rc = true; } let m = e.cache.get(R[id]); if (!m) { m = node(q, 'law', R[id], e, { river: +id }); e.cache.set(u.rivers[id], m); } R[id] = m; } }
    u.rivers = R;
    u.laws = u.laws.concat(e); u.had = u.had.concat(e);
    push(u, t, e, { changed });
    return true;
  }
  function applyWordTo(u, e, t, from) {
    const L = u.lex, c = e.c; let n = null;
    if (e.how === 'shift') { if (!L[e.src]) return false; if (L[c] && L[c].ety === L[e.src].ety) return false; n = node(L[e.src].w, 'shift', L[e.src], e, { c, from: e.src, ety: L[e.src].ety, old: L[c] }); }
    else if (e.how === 'compound') { if (!L[e.a] || !L[e.b]) return false; const [a, b] = proto.modFirst ? [L[e.a], L[e.b]] : [L[e.b], L[e.a]]; n = node(join(stem(a.w), b.w, true), 'compound', [a, b], e, { c, ety: 'e' + e.id, old: L[c] }); }
    else if (e.how === 'dim') { if (!L[c] || !L[CI.small] || L[c].w.s.length > 4) return false; n = node(join(L[c].w, clip(L[CI.small].w), true), 'dim', [L[c], L[CI.small]], e, { c, ety: L[c].ety }); if (n.w.s.length < L[c].w.s.length + 1) return false; }
    else if (e.how === 'coin') { n = from ? carried(u, from, e) : node(e.form, 'coin', null, e, { c, ety: 'e' + e.id, old: L[c] }); }
    else { n = from ? carried(u, from, e) : null; }
    if (!n) return false;
    if (from && L[c] && n.w && key(n.w) === key(L[c].w)) return false;
    lexical(u, c, n, e); u.had = u.had.concat(e); push(u, t, e);
    return true;
  }
  function carried(u, from, e) {
    const src = V[from].lex[e.c]; if (!src) return null;
    const w = adapt(src.w, inventory(u.lex));
    const kk = key(w) + from; let n = e.cache.get(kk);
    const same = lexDist(u.lex, V[from].lex) < 0.3;
    if (!n) { n = node(w, same ? 'passed' : 'loan', src, e, { c: e.c, ety: src.ety, village: from, old: u.lex[e.c] }); e.cache.set(kk, n); }
    return n;
  }

  // --- choosing the next change of habit
  function stats(L) {
    let short = 0, n = 0; const f = new Map();
    for (const x of L) { if (!x) continue; n++; if (x.w.s.length <= 2) short++; const k = key(x.w); f.set(k, (f.get(k) || 0) + 1); }
    return { short: short / n, distinct: f.size / n, vows: [...inventory(L)].filter(isV).length };
  }
  const vowelMergers = new Set(['indo-iranian', 'e-i', 'o-u', 'akanye', 'length-gone', 'unround', 'denasal', 'open-mid', 'ae-raise', 'raise-weak']);
  function pickLaw(v, t) {
    const L = v.lex, st = stats(L);
    const recent = new Map(); for (const e of v.laws) recent.set(e.law, e.t);
    const pool = [];
    for (const law of LAWS) {
      let w = law.w;
      const lastT = recent.get(law.id);
      if (lastT !== undefined) { if (t - lastT < 45) continue; w *= 0.35; }
      for (const e of v.laws) { const a = LAW[e.law].after; if (a && a[law.id] && t - e.t < 40) w *= a[law.id]; }
      if (law.kind === 'loss') w *= Math.max(0.12, 1 - st.short * 3.2);
      if (vowelMergers.has(law.id) && st.vows <= 5) w *= 0.12;
      if (law.kind === 'vowel' && st.vows >= 11 && !vowelMergers.has(law.id)) w *= 0.3;
      if (law.need && !law.need(L)) continue;
      pool.push([law, w]);
    }
    for (let k = 0; k < 14; k++) {
      const law = rng.weighted(pool);
      let hit = 0; const f = new Set(); let n = 0;
      for (const x of L) { if (!x) continue; n++; const w = applyLaw(law, x.w); if (w !== x.w) hit++; f.add(key(w)); }
      const share = hit / n;
      if (share < (law.rare ? 0.012 : 0.03)) continue;
      const lost = st.distinct - f.size / n;
      if (lost > 0.05 || (lost > 0.025 && rng.chance(0.7))) continue;
      if (share > 0.6 && rng.chance(0.5)) continue;
      return law;
    }
    return null;
  }
  function pickWord(v, t) {
    const L = v.lex;
    // worn-down and look-alike words get replaced first
    const f = new Map(); for (const x of L) if (x) { const k = key(x.w); f.set(k, (f.get(k) || 0) + 1); }
    const pool = [];
    for (const c of CONCEPTS) { const x = L[c.i]; if (!x) continue; let w = c.turn * c.turn; if (x.w.s.length <= 2) w *= 5; if (f.get(key(x.w)) > 1) w *= 4; if (x.w.s.length === 1) w *= 8; pool.push([c, w]); }
    for (let k = 0; k < 10; k++) {
      const c = rng.weighted(pool);
      const worn = L[c.i].w.s.length <= 2 || f.get(key(L[c.i].w)) > 1;
      const opts = [];
      for (const s of SHIFTS) if (s[0] === c.id && L[CI[s[1]]] && L[CI[s[1]]].ety !== L[c.i].ety) opts.push([{ type: 'word', how: 'shift', c: c.i, src: CI[s[1]], real: s[2] }, 3]);
      for (const s of COMPOUNDS) if (s[0] === c.id && L[CI[s[1]]] && L[CI[s[2]]]) opts.push([{ type: 'word', how: 'compound', c: c.i, a: CI[s[1]], b: CI[s[2]], real: s[3] }, 1.8]);
      if (worn && c.cls !== 'q' && c.cls !== 'v') opts.push([{ type: 'word', how: 'dim', c: c.i }, 5]);
      if (c.id === 'butterfly' || c.id === 'dog') opts.push([{ type: 'word', how: 'coin', c: c.i, form: coin(v, c.id) }, c.id === 'butterfly' ? 8 : 2]);
      if (opts.length) return rng.weighted(opts);
    }
    return null;
  }
  function coin(v, id) {
    const inv = [...inventory(v.lex)].sort();
    const cs = inv.filter((g) => isC(g) && ['p', 'b', 'm', 't', 'd', 'l', 'k', 'f', 'v', 's', 'ʃ', 'w'].includes(g)), ls = inv.filter((g) => ['l', 'r', 'n', 'p', 'm', 'ʁ', 't'].includes(g)), vs = inv.filter((g) => isV(g) && !vi(g).long && !vi(g).nasal && g !== 'ə');
    if (cs.length < 2 || !ls.length || !vs.length) return { s: ['p', 'a', 'p', 'i'], x: 1 };
    const c = rng.pick(cs), l = rng.pick(ls), a = rng.pick(vs), b = rng.pick(vs);
    if (id === 'dog') return repair({ s: [c, a, rng.pick(cs), rng.pick(['a', b])], x: 1 });
    const form = rng.pick([[c, a, l, c, a, l], [c, a, c, a, l, b], [c, a, l, a, c, b], [c, a, c, b, l], [c, b, l, l, a]]);
    return repair({ s: form, x: 1 });
  }

  // --- begin: one valley
  const mid = sites.map((s) => { const d = hypot(s.x - 500, s.y - 500) / 500; return [s.size * 0.5 + (s.river >= 0 ? 0.6 : 0) - Math.abs(d - rng.range(0.15, 0.4)) * 2 - s.h + (s.coast ? -2 : 0) + rng.next() * 0.8, s.i]; }).sort((a, b) => b[0] - a[0]);
  const home = V[mid[0][1]];
  home.lex = protoLex; home.born = 0; home.rivers = learnRivers(home); home.name = christen(home, 0); push(home, 0, { type: 'found', t: 0 });
  settled.push(home.i);

  const spreads = [];
  const nSpread = rng.int(2, 4), spreadAt = Array.from({ length: nSpread }, () => rng.int(80, 172)).sort((a, b) => a - b);

  for (let t = 1; t <= TICKS; t++) {
    yield t;
    // settling
    for (const i of settled.slice()) {
      const v = V[i];
      for (const e of nb[i]) {
        const u = V[e.to]; if (u.lex) continue;
        const p = t > 95 ? 0.4 : e.sea ? (t > 22 ? 0.06 : 0) : 0.03 + 0.24 * e.g * (0.4 + 0.6 * Math.min(1, t / 45));
        if (rng.chance(p)) {
          u.lex = v.lex; u.laws = v.laws; u.had = v.had; u.order = v.order; u.born = t; u.from = i;
          u.rivers = learnRivers(u); u.name = christen(u, t);
          push(u, t, { type: 'found', t }, { from: i });
          settled.push(u.i);
          meetSea(u, t);
        }
      }
    }
    // changes on the move
    for (let k = live.length - 1; k >= 0; k--) {
      const e = live[k];
      if (t - e.t > e.life) { live.splice(k, 1); e.cache = null; e.front = null; continue; }
      if (e.t === t) continue;
      const adds = [];
      for (const i of [...e.got.keys()]) {
        if (t - e.got.get(i) > 9) continue;
        const v = V[i];
        for (const q of nb[i]) {
          const u = V[q.to]; if (!u.lex || e.got.has(u.i)) continue;
          if (u.had.includes(e)) { e.got.set(u.i, t); continue; }
          if (e.type === 'spread') {
            if (u.lex === v.lex) { e.got.set(u.i, t); continue; }
            if (e.n >= e.max || !rng.chance(0.5 * q.g * e.vig + 0.03)) continue;
            adds.push([u, v]); e.n++; e.got.set(u.i, t); continue;
          }
          const d = lexDist(u.lex, v.lex);
          const lim = e.type === 'word' ? (e.how === 'loan' || e.how === 'coin' || e.firstSea ? 0.95 : 0.6) : 0.62;
          const understand = Math.max(0, 1 - d / lim);
          const weight = Math.min(1.5, sites[i].size / sites[u.i].size);
          const p = 0.55 * q.g * e.vig * (0.25 + 0.75 * understand) * understand * weight;
          if (rng.chance(p)) { adds.push([u, v]); e.got.set(u.i, t); }
        }
      }
      for (const [u, v] of adds) {
        let ok = false;
        if (e.type === 'law') ok = applyLawTo(u, e, t);
        else if (e.type === 'word') { if (e.firstSea && u.lex[CI.sea]) ok = false; else ok = applyWordTo(u, e, t, v.i); }
        else ok = replace(u, v, e, t);
        if (!ok) { e.got.delete(u.i); (e.refused = e.refused || new Set()).add(u.i); }
      }
    }
    // new habits
    let rate = 0.09 + 0.0058 * settled.length;
    while (rate > 0) {
      if (rng.chance(Math.min(1, rate))) {
        const v = V[rng.weighted(settled.map((i) => [i, pow(sites[i].size, 1.5)]))];
        const law = pickLaw(v, t);
        if (law) {
          const e = register({ type: 'law', law: law.id }, v, t, Math.min(1.8, 0.35 + 1.35 * pow(rng.next(), 1.4)), rng.int(14, 40));
          if (!applyLawTo(v, e, t)) { events.pop(); live.pop(); }
        }
      }
      rate -= 1;
    }
    let wr = 0.1 + 0.0095 * settled.length;
    while (wr > 0) {
      if (rng.chance(Math.min(1, wr))) {
        const v = V[rng.pick(settled)];
        if (rng.chance(0.42)) {
          // borrow something useful from a neighbour who talks differently
          const q = rng.pick(nb[v.i]), u = V[q.to];
          if (u.lex && lexDist(u.lex, v.lex) > 0.3) {
            const c = CI[rng.pick(CULTURAL)];
            if (v.lex[c] && u.lex[c] && nodeDist(u.lex[c], v.lex[c]) > 0.45) {
              const e = register({ type: 'word', how: 'loan', c, giver: u.i }, v, t, rng.range(0.4, 1.3), rng.int(8, 26));
              if (!applyWordTo(v, e, t, u.i)) { events.pop(); live.pop(); }
            }
          }
        } else {
          const w = pickWord(v, t);
          if (w) { const e = register(w, v, t, Math.min(1.5, 0.3 + 1.1 * pow(rng.next(), 1.5)), rng.int(8, 30)); if (!applyWordTo(v, e, t, null)) { events.pop(); live.pop(); } }
        }
      }
      wr -= 1;
    }
    // names wear
    if (t % 5 === 0) for (const i of settled) { const v = V[i]; if (t - v.born > 15 && v.name.w.s.length >= 7 && rng.chance(0.1)) { const w = wear(v.name.w); if (w !== v.name.w && w.x >= 0 && w.s.length < v.name.w.s.length) { v.name = node(w, 'worn', v.name, null, { t }); push(v, t, { type: 'worn', t }); } } }
    // word order drifts too, slowly
    if (settled.length > 40 && rng.chance(0.02)) {
      const v = V[rng.pick(settled)]; const to = rng.pick(['SOV', 'SVO', 'VSO'].filter((o) => o !== v.order));
      const e = register({ type: 'order', to }, v, t, 0, 0);
      const seen = new Set([v.i]), q = [v.i], max = rng.int(8, 45);
      while (q.length && seen.size < max) { const i = q.shift(); for (const n of nb[i]) if (!seen.has(n.to) && V[n.to].lex && lexDist(V[n.to].lex, V[i].lex) < 0.42 && rng.chance(0.4 + n.g * 0.5)) { seen.add(n.to); q.push(n.to); } }
      for (const i of seen) { V[i].order = to; e.got.set(i, t); push(V[i], t, e); }
    }
    // now and then one people's speech rolls over its neighbours
    while (spreadAt.length && spreadAt[0] <= t) {
      spreadAt.shift();
      const far = settled.map((i) => { let d = 0, n = 0; const ring = new Set(); for (const a of nb[i]) for (const b of nb[a.to]) ring.add(b.to); for (const j of ring) if (V[j].lex) { d += lexDist(V[i].lex, V[j].lex); n++; } return [i, n ? (d / n) * (d / n) * sites[i].size * sites[i].size : 0]; });
      const v = V[rng.weighted(far)];
      const e = register({ type: 'spread', n: 0, max: rng.int(18, 60) }, v, t, rng.range(0.7, 1.3), rng.int(18, 34));
      // its own kin join first
      const q = [v.i]; while (q.length) { const i = q.shift(); for (const a of nb[i]) if (V[a.to].lex && !e.got.has(a.to) && lexDist(V[a.to].lex, v.lex) < 0.13 && e.got.size < 12) { e.got.set(a.to, t); q.push(a.to); } }
      e.core = e.got.size; spreads.push(e);
    }
  }

  function replace(u, v, e, t) {
    const d = lexDist(u.lex, v.lex);
    if (d < 0.22) return false;
    const old = u.lex, L = v.lex.slice(), inv = inventory(v.lex);
    const keep = rng.shuffle(CULTURAL.concat(['mountain', 'forest', 'valley', 'cheek', 'pot', 'worm'])).slice(0, rng.int(2, 5));
    const kept = [];
    for (const k of keep) { const c = CI[k]; if (old[c] && L[c] && old[c].ety !== L[c].ety || (old[c] && L[c] && nodeDist(old[c], L[c]) > 0.6)) { L[c] = node(adapt(old[c].w, inv), 'substrate', old[c], e, { c, ety: old[c].ety, village: u.i, old: L[c] }); kept.push(c); } }
    mkLex(L);
    const was = { lex: old, name: u.name };
    u.lex = L; u.laws = v.laws; u.had = v.had; u.order = v.order;
    u.name = node(adapt(u.name.w, inv), 'kept', u.name, e);
    const R = {}; for (const id in u.rivers) R[id] = node(adapt(u.rivers[id].w, inv), 'kept', u.rivers[id], e, { river: +id }); u.rivers = R;
    push(u, t, e, { was, kept, via: v.i });
    return true;
  }
  for (const e of events) { e.cache = null; e.front = null; e.reach = 0; e.last = e.t; }
  for (const v of V) { for (const e of v.had) e.reach++; for (const s of v.tl) if (s.t > s.e.last) s.e.last = s.t; }
  return { V, events, proto, older, home: home.i, protoLex };
}

export function runHistory(seed, land) { const g = historySteps(seed, land); for (;;) { const r = g.next(); if (r.done) return r.value; } }

export const at = (v, t) => { const T = v.tl; if (!T.length || T[0].t > t) return null; let lo = 0, hi = T.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (T[m].t <= t) lo = m; else hi = m - 1; } return T[lo]; };
export { CORE };
