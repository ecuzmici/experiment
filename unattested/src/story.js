// Reads a word backwards and says what happened to it.
import { at, TICKS, STEP } from './history.js';
import { LAW } from './laws.js';
import { CONCEPTS, CI, DIM_REAL, COIN_REAL } from './lexicon.js';
import { nameOf, plain } from './phon.js';
import { SLICE } from './world.js';

export const yr = (t) => String(Math.round(t) * STEP);
export const langOf = (W, i, t) => { const c = W.census.get(Math.round(t / SLICE) * SLICE) || W.census.get(TICKS); const k = c ? c.of[i] : -1; return k >= 0 ? c.langs[k] : null; };
export const placeName = (W, i, t = TICKS) => { const s = at(W.V[i], t); return s ? nameOf(s.name.w) : ''; };

// when, and in which village, each change reached the speech now found in village i
export function lineage(W, i, t) {
  const seen = new Map(), path = [];
  let cur = i, T = t;
  for (let guard = 0; guard < 400; guard++) {
    const tl = W.V[cur].tl; let jump = null;
    path.push(cur);
    for (let k = tl.length - 1; k >= 0; k--) {
      const s = tl[k]; if (s.t > T) continue;
      if (s.e.type === 'found') { if (s.from !== undefined) jump = [s.from, s.t]; break; }
      if (!seen.has(s.e)) seen.set(s.e, { t: s.t, i: cur, s });
      if (s.e.type === 'spread' && s.via !== undefined) { jump = [s.via, s.t]; break; }
    }
    if (!jump) break;
    [cur, T] = jump;
  }
  return { seen, path };
}

const gloss = (c) => CONCEPTS[c].gloss;
export function tellWord(W, i, c, t) {
  const s = at(W.V[i], t); if (!s) return null;
  return tell(W, s.lex[c], i, t, c);
}
export function tellName(W, i, t) { const s = at(W.V[i], t); return s ? tell(W, s.name, i, t, null, true) : null; }

// steps run from the present down to the oldest form
export function tell(W, node, i, t, c, isName) {
  const steps = []; let L = lineage(W, i, t), n = node, v = i, now = t, mean = c;
  const colour = (vi, tt) => { const s = at(W.V[vi], tt); return s ? s.rgb : [230, 230, 230]; };
  for (let guard = 0; n && guard < 120; guard++) {
    const e = n.e, hit = e && L.seen.get(e), tt = hit ? hit.t : now, where = hit ? hit.i : v;
    const st = { t: tt, i: where, w: n.w, node: n, k: n.k, mean, rgb: colour(where, tt), e };
    if (n.k === 'law') { const law = LAW[e.law]; st.law = law; st.title = law.name; st.rule = law.rule; st.real = law.real; steps.push(st); n = n.p; now = tt; v = where; continue; }
    if (n.k === 'shift') { st.title = `The word for “${gloss(n.from)}” came to mean “${gloss(mean)}”`; st.real = e.real; st.old = n.old; steps.push(st); mean = n.from; n = n.p; now = tt; v = where; continue; }
    if (n.k === 'compound') { const [a, b] = n.p; st.title = `Two words said as one: ${plain(a.w)} “${gloss(a.c ?? 0)}” and ${plain(b.w)} “${gloss(b.c ?? 0)}”`; st.real = e.real; st.old = n.old; st.end = true; steps.push(st); break; }
    if (n.k === 'dim') { st.title = `Worn too short, so “little” was added: ${plain(n.p[0].w)} + ${plain(n.p[1].w)}`; st.real = DIM_REAL; steps.push(st); n = n.p[0]; now = tt; v = where; continue; }
    if (n.k === 'coin') { st.title = 'A new word, made up on the spot'; st.real = COIN_REAL[CONCEPTS[mean].id]; st.old = n.old; st.end = true; steps.push(st); break; }
    if (n.k === 'loan' || n.k === 'passed') {
      const from = n.village, fl = langOf(W, from, tt);
      const changed = plain(n.w) !== plain(n.p.w);
      st.title = n.k === 'loan' ? `Borrowed from ${fl ? fl.name + ' speakers in ' : ''}${placeName(W, from, tt)}` : `Picked up from ${placeName(W, from, tt)}, next door`;
      if (changed) st.title += `, where it was ${plain(n.p.w)}`;
      st.old = n.old; steps.push(st); L = lineage(W, from, tt); v = from; now = tt; n = n.p; continue;
    }
    if (n.k === 'substrate') { const own = W.V[n.village].tl.find((s) => s.e === e && s.via !== undefined), t0 = own ? own.t : tt; st.t = t0; st.i = n.village; st.title = `Kept from the older speech of ${n.village === i ? 'this place' : placeName(W, n.village, t0)}`; st.old = n.old; steps.push(st); L = lineage(W, n.village, t0 - 1); v = n.village; now = t0 - 1; n = n.p; continue; }
    if (n.k === 'kept') { const lost = langOf(W, where, tt - 1), nw = langOf(W, where, Math.min(TICKS, tt + SLICE)); st.title = `The ${lost ? lost.name : 'old'} speakers here changed to ${nw ? nw.name : 'a new language'}. The name stayed`; steps.push(st); L = lineage(W, where, tt - 1); v = where; now = tt - 1; n = n.p; continue; }
    if (n.k === 'worn') { st.t = n.t; st.title = 'Said so often that it lost a piece'; steps.push(st); n = n.p; continue; }
    if (n.k === 'name') {
      st.t = n.t; st.title = n.mod ? `Named “${gloss(CI[n.mod])} ${gloss(CI[n.head])}”` : `Named “${gloss(CI[n.head])}”`; st.parts = n.p; st.end = true; steps.push(st); break;
    }
    if (n.k === 'heard') { if (n.p.k === 'older') { st.t = -1; st.title = 'Learned from the people who were here first'; st.w = n.p.w; st.end = true; st.older = true; steps.push(st); break; } n = n.p; continue; }
    if (n.k === 'older') { st.t = e ? tt : -1; st.title = 'Taken from the people who were here first'; st.older = true; st.end = true; steps.push(st); break; }
    if (n.k === 'root') { st.t = 0; st.title = 'The first language'; st.root = true; st.end = true; steps.push(st); break; }
    break;
  }
  return steps;
}

// every unrelated word for one idea, with who uses it
export function etyma(W, c, t) {
  const m = new Map();
  W.V.forEach((v, i) => { const s = at(v, t); if (!s) return; const n = s.lex[c], k = n ? n.ety : '-'; if (!m.has(k)) m.set(k, { k, v: [], forms: new Map() }); const g = m.get(k); g.v.push(i); if (n) { const f = plain(n.w); if (!g.forms.has(f)) g.forms.set(f, { n: 0, i, w: n.w }); g.forms.get(f).n++; } });
  return [...m.values()].sort((a, b) => b.v.length - a.v.length);
}
export function originLine(W, node) {
  let n = node;
  while (n && (n.k === 'law' || n.k === 'loan' || n.k === 'passed' || n.k === 'substrate' || n.k === 'dim')) n = Array.isArray(n.p) ? n.p[0] : n.p;
  if (!n) return '';
  if (n.k === 'root') return `from the first language, *${plain(n.w)}`;
  if (n.k === 'shift') return `once meant “${gloss(n.from)}”`;
  if (n.k === 'compound') return `from “${gloss(n.p[0].c ?? 0)}” and “${gloss(n.p[1].c ?? 0)}”`;
  if (n.k === 'coin') return 'invented';
  if (n.k === 'older') return 'from the people who were here first';
  return '';
}
