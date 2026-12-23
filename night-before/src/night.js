// One evening, start to finish. People go where they like to go; some of them have
// something to hide; one of them takes something. Then we work out what each of them could
// honestly say about it, and check that the answer can be reached from that alone.
import { Rng } from './rng.js';
import { CAST, WHO } from './cast.js';
import { COMMON, through, SLOTS } from './house.js';
import { SECRETS, THINGS, FOUND, EVES } from './cases.js';

const T = SLOTS;

export function draft(rng, opt = {}) {
  const N = opt.people || 7;
  // seven people, with a pianist or two and at least one pipe or scent among them
  let cast;
  do cast = rng.shuffle(CAST).slice(0, N).map((c) => c.id); while (count(cast, 'piano') < 1 || count(cast, 'pipe') + count(cast, 'lavender') < 1 || (opt.with && !opt.with.every((w) => cast.includes(w))));
  const eve = opt.eve ? EVES.find((e) => e.id === opt.eve) : rng.pick(EVES.filter((e) => !e.only));
  const thing = opt.thing ? THINGS.find((x) => x.id === opt.thing) : rng.pick(THINGS.filter((x) => !x.only || x.only === eve.id));
  const R = thing.room, X = rng.pick(Object.keys(FOUND).filter((r) => r !== R));
  const order = rng.shuffle(cast), thief = order[0];
  const k = rng.int(1, T - 2), h = k + 1; // taken at k, hidden half an hour later
  const loc = {}, act = {}, hide = {}, lie = {};
  for (const p of cast) { loc[p] = Array(T).fill(null); act[p] = Array(T).fill(null); hide[p] = Array(T).fill(null); lie[p] = Array(T).fill(null); }
  loc[thief][k] = R; act[thief][k] = { theft: 1 }; hide[thief][k] = 'theft'; loc[thief][h] = X; act[thief][h] = { stash: 1 }; hide[thief][h] = 'stash';
  // secrets
  const secrets = [], free = order.slice(1); let want = opt.secrets || rng.int(2, 3), usedRooms = new Set();
  const pool = rng.shuffle(SECRETS.filter((s) => s.room !== R)); let pairs = 0;
  for (const s of pool) {
    if (!want || free.length < s.n) continue; if (s.n === 2 && pairs) continue; if (s.n === 1 && !pairs && want === 1) continue;
    const len = rng.chance(0.45) ? 2 : 1, t0 = rng.int(Math.max(0, k - 1), Math.min(T - len, k + 1)), who = free.splice(0, s.n);
    if (who.includes(s.not)) { free.push(...who); continue; }
    if (usedRooms.has(s.room)) { free.push(...who); continue; } usedRooms.add(s.room);
    if (s.n === 2) pairs++;
    for (const p of who) for (let t = t0; t < t0 + len; t++) { loc[p][t] = s.room; act[p][t] = { secret: s.id }; hide[p][t] = s.id; }
    secrets.push({ id: s.id, who, t0, len }); want--;
  }
  if (want) return null;
  // the rest of the evening
  const secretAt = (r, t) => secrets.some((s) => t >= s.t0 && t < s.t0 + s.len && SECRETS.find((q) => q.id === s.id).room === r);
  for (const p of rng.shuffle(cast)) {
    const c = WHO[p]; let t = 0;
    while (t < T) {
      if (loc[p][t]) { t++; continue; }
      const w = COMMON.map((r) => [r, c.rooms[r] ? 3 : 0.35]); w.push(['bed', 0.5 + 0.42 * t]);
      let len = rng.weighted([[1, 5], [2, 4], [3, 1]]), room;
      for (let g = 0; g < 30; g++) { room = rng.weighted(w); if (room === R && inside(k, t, len)) continue; if (secretAt(room, t) && rng.chance(0.85)) continue; if (cast.filter((q) => loc[q][t] === room).length > 3) continue; break; }
      if (room === R && inside(k, t, len)) room = 'bed';
      const a = room === 'bed' ? { bed: rng.int(0, 2) } : c.rooms[room] ? { own: 1 } : { any: rng.int(0, 2) };
      for (; len > 0 && t < T && !loc[p][t]; len--, t++) { if (room === R && t === k) break; loc[p][t] = room; act[p][t] = a; }
    }
  }
  // the lies: a place to have been instead
  const instead = (p, t, not) => {
    const c = WHO[p], w = [['bed', 4]]; const prev = t ? loc[p][t - 1] : null; if (prev && prev !== 'bed' && prev !== R && !hide[p][t - 1]) w.push([prev, 2.6]);
    for (const r of Object.keys(c.rooms)) if (r !== R) w.push([r, 0.55]);
    let r; for (let g = 0; g < 40; g++) { r = rng.weighted(w); if (r !== loc[p][t] && r !== not) break; } return r;
  };
  for (const p of cast) for (let t = 0; t < T; t++) if (hide[p][t]) {
    if (t && hide[p][t - 1] === hide[p][t]) { lie[p][t] = lie[p][t - 1]; continue; }
    const r = instead(p, t); lie[p][t] = { room: r, act: r === 'bed' ? { bed: rng.int(0, 2) } : WHO[p].rooms[r] ? { own: 1 } : { any: rng.int(0, 2) } };
  }
  // what the thief falls back on
  const second = {}; second[k] = (() => { const busy = (r) => cast.some((q) => loc[q][k] === r); const s = rng.shuffle(SECRETS.filter((q) => q.n === 1 && q.room !== R && q.room !== lie[thief][k].room && !busy(q.room) && !secrets.some((z) => z.id === q.id)))[0]; return s ? { room: s.room, secret: s.id } : null; })();
  { const s = rng.shuffle(SECRETS.filter((q) => q.n === 1 && q.room === X && !secrets.some((z) => z.id === q.id)))[0]; second[h] = { room: X, secret: s ? s.id : null }; }
  if (!second[k] || !second[h].secret) return null;
  // what they told one another while they sat together
  const told = [];
  for (let t = 1; t < T; t++) for (const p of cast) for (const q of cast) {
    if (p === q || loc[p][t] !== loc[q][t] || loc[p][t] === 'bed' || hide[p][t] || hide[q][t] || !rng.chance(0.22)) continue;
    const back = rng.int(Math.max(0, t - 3), t - 1); if (loc[p][back] === loc[q][back]) continue;
    if (told.some((x) => x.by === p && x.to === q)) continue;
    told.push({ by: p, to: q, t: back, room: (lie[p][back] || { room: loc[p][back] }).room });
  }
  return { cast, eve, thing: thing.id, R, X, thief, k, h, loc, act, hide, lie, secrets, second, told };
}
const inside = (k, t, len) => k >= t && k < t + len;
export const count = (cast, tr) => cast.filter((c) => WHO[c].traits.includes(tr)).length;
export const has = (p, tr) => WHO[p].traits.includes(tr);

// ---------------------------------------------------------------- what someone could honestly say
// who p saw during half hour t, and how
export function sights(N, p, t) {
  const { loc, cast } = N, r = loc[p][t], out = [];
  if (r !== 'bed') for (const q of cast) if (q !== p && loc[q][t] === r) out.push({ who: q, t, room: r, how: 'with' });
  if (t > 0) {
    // people glimpsed on the way
    for (const m of through(loc[p][t - 1], r)) for (const q of cast) if (q !== p && loc[q][t] === m) out.push({ who: q, t, room: m, how: 'pass' });
    // people who walked through on their way somewhere with only one door
    for (const q of cast) { if (q === p) continue; const a = loc[q][t - 1], b = loc[q][t]; if (a === b) continue; if ((r === 'kitchen' && b === 'cellar') || (r === 'salon' && b === 'glass')) out.push({ who: q, t, room: b, how: 'went' }); }
  }
  return out;
}
const smells = (N, p, t) => { // a pipe or a scent left hanging in the air
  if (!t) return null; const r = N.loc[p][t]; if (r === 'bed' || N.loc[p][t - 1] === r) return null;
  for (const tr of ['pipe', 'lavender']) { if (has(p, tr)) continue; const before = N.cast.filter((q) => N.loc[q][t - 1] === r && has(q, tr)), now = N.cast.some((q) => N.loc[q][t] === r && has(q, tr)); if (before.length && !now) return { trait: tr, room: r, t: t - 1 }; }
  return null;
};
export const pianoAt = (N, t) => N.cast.find((q) => N.loc[q][t] === 'music' && has(q, 'piano') && N.act[q][t].own && !N.hide[q][t]) || null;
const HEAR = (r) => !['cellar', 'glass', 'attic'].includes(r);

// you notice the thing if you are in its room, or walk through (nobody looks at a hall wall in passing)
function notices(N, p, t) {
  if (t === N.k) return null; const r = N.loc[p][t];
  if (r !== N.R && !(t && N.R !== 'hall' && through(N.loc[p][t - 1], r).includes(N.R))) return null;
  return t < N.k ? 'here' : 'gone';
}
export function answerTime(N, p, t) {
  const L = N.lie[p][t];
  const quiet = { p, t, kind: 'time' };
  const told = N.told.filter((x) => x.to === p && x.t === t);
  if (L) return { ...quiet, claim: L.room, act: L.act, sights: [], alone: L.room !== 'bed', thing: null, smell: null, piano: false, steps: null, told };
  const r = N.loc[p][t], s = sights(N, p, t), pi = pianoAt(N, t);
  let steps = null; if (r === 'bed') { const up = N.cast.filter((q) => N.loc[q][t] === 'attic'); if (up.length) steps = { room: 'attic', t, stick: up.length === 1 && has(up[0], 'stick'), many: up.length > 1 }; }
  return { ...quiet, claim: r, act: N.act[p][t], sights: s, alone: r !== 'bed' && !s.some((x) => x.how === 'with'), thing: notices(N, p, t), smell: smells(N, p, t), piano: !!pi && pi !== p && r !== 'music' && HEAR(r), steps, told };
}
export function answerPerson(N, p, q) {
  const s = []; for (let t = 0; t < T; t++) if (!N.lie[p][t]) s.push(...sights(N, p, t).filter((x) => x.who === q));
  return { p, q, kind: 'person', sights: s, told: N.told.filter((x) => x.to === p && x.by === q) };
}
export function answerThing(N, p) {
  const obs = []; for (let t = 0; t < T; t++) if (!N.lie[p][t]) { const s = notices(N, p, t); if (s) obs.push({ t, state: s }); }
  return { p, kind: 'thing', obs };
}
export function answerCaught(N, p, t) {
  if (!N.lie[p][t]) return { p, t, kind: 'caught', stands: true };
  if (p === N.thief) { const s = N.second[t]; return { p, t, kind: 'caught', claim: s.room, secret: s.secret, sights: t === N.h ? sights(N, p, t) : [], alone: t !== N.h, partner: null }; }
  const sec = N.secrets.find((s) => s.who.includes(p) && t >= s.t0 && t < s.t0 + s.len);
  const span = Array.from({ length: sec.len }, (_, i) => sec.t0 + i);
  return { p, t, kind: 'caught', claim: N.loc[p][t], secret: sec.id, partner: sec.who.find((q) => q !== p) || null, span, sights: span.flatMap((u) => sights(N, p, u)), alone: false };
}

// ---------------------------------------------------------------- the notebook: only what has been said
export class Notebook {
  constructor(N) { // the notebook knows the opening facts and nothing else about N
    this.cast = N.cast; this.R = N.R; this.X = N.X; this.cells = {}; for (const p of N.cast) this.cells[p] = Array.from({ length: T }, () => ({ claims: [], seen: [], told: [], asked: false, caught: false, stands: false, comp: null }));
    this.obs = []; this.piano = new Set(); this.anon = []; this.asked = new Set(); this.log = [];
  }
  static id(a) { return a.kind === 'time' ? `t:${a.p}:${a.t}` : a.kind === 'person' ? `p:${a.p}:${a.q}` : a.kind === 'thing' ? `x:${a.p}` : `c:${a.p}:${a.t}`; }
  add(a) {
    const id = Notebook.id(a); if (this.asked.has(id)) return false; this.asked.add(id); this.log.push(a);
    const see = (s) => { for (const x of s) { const c = this.cells[x.who][x.t]; if (!c.seen.some((y) => y.by === a.p)) c.seen.push({ room: x.room, by: a.p, how: x.how }); } };
    if (a.kind === 'time') {
      const c = this.cells[a.p][a.t]; c.asked = true; c.claims.push({ room: a.claim }); c.comp = a.sights.filter((x) => x.how === 'with').map((x) => x.who); see(a.sights);
      if (a.thing) this.obs.push({ t: a.t, state: a.thing, by: a.p }); if (a.piano) this.piano.add(a.t);
      if (a.smell) this.anon.push({ room: a.smell.room, t: a.smell.t, trait: a.smell.trait, by: a.p }); if (a.steps && a.steps.stick) this.anon.push({ room: 'attic', t: a.t, trait: 'stick', by: a.p });
      for (const x of a.told) this.tell(x, a.p);
    } else if (a.kind === 'person') { see(a.sights); for (const x of a.told) this.tell(x, a.p); }
    else if (a.kind === 'thing') for (const o of a.obs) { if (!this.obs.some((q) => q.t === o.t && q.by === a.p)) this.obs.push({ ...o, by: a.p }); }
    else if (a.stands) { const c = this.cells[a.p][a.t]; c.caught = c.stands = true; }
    else { for (const u of a.span || [a.t]) { const c = this.cells[a.p][u]; c.caught = true; c.asked = true; c.claims.push({ room: a.claim, again: true }); c.comp = a.sights.filter((x) => x.how === 'with' && x.t === u).map((x) => x.who); } see(a.sights); }
    return true;
  }
  tell(x, to) { const c = this.cells[x.by][x.t]; if (!c.told.some((y) => y.to === to)) c.told.push({ room: x.room, to }); }
  // places people were certainly in: seen by somebody, or the only one it could have been
  sure() {
    const S = {}; for (const p of this.cast) S[p] = this.cells[p].map((c) => (c.seen.length ? c.seen[0].room : null));
    const marks = [...[...this.piano].map((t) => ({ room: 'music', t, trait: 'piano' })), ...this.anon];
    for (let ch = true; ch;) { ch = false; for (const m of marks) { const can = this.cast.filter((p) => has(p, m.trait) && (S[p][m.t] === null || S[p][m.t] === m.room)); if (can.length === 1 && S[can[0]][m.t] === null) { S[can[0]][m.t] = m.room; ch = true; } } }
    return S;
  }
  window() { // the half hours in which the thing can have gone: it was there at eight, and gone by half past eleven
    let a = 0, b = T - 1; for (const o of this.obs) { if (o.state === 'here') a = Math.max(a, o.t); else b = Math.min(b, o.t); } return [a + 1, b - 1];
  }
  suspects() {
    const S = this.sure(), [a, b] = this.window(), out = [];
    const barred = (p, r, t) => this.cast.some((w) => w !== p && S[w][t] === r && this.cells[w][t].asked && this.cells[w][t].comp && this.cells[w][t].claims.some((c) => c.room === r) && !this.cells[w][t].comp.includes(p));
    for (const p of this.cast) {
      let ok = false;
      for (let k = a; k <= Math.min(b, T - 2) && !ok; k++) if (S[p][k] === null && (S[p][k + 1] === this.X || (S[p][k + 1] === null && !barred(p, this.X, k + 1)))) ok = true;
      if (ok) out.push(p);
    }
    return out;
  }
  // stories that cannot both be true
  clash(p, t) {
    const c = this.cells[p][t]; if (!c.claims.length) return null; const now = c.claims[c.claims.length - 1].room;
    const s = c.seen.find((x) => x.room !== now); if (s) return { by: s.by, room: s.room, how: 'seen' };
    const all = this.sure(), S = all[p][t]; if (S && S !== now) return { by: null, room: S, how: 'must' };
    if (S) return null; // somebody can vouch for them
    if (now !== 'bed') for (const w of this.cast) { if (w === p || (all[w][t] && all[w][t] !== now)) continue; /* a story already disproved casts no doubt on anyone */ const d = this.cells[w][t]; if (d.claims.length && d.claims[d.claims.length - 1].room === now && d.comp && !d.comp.includes(p) && !(c.comp && c.comp.includes(w))) return { by: w, room: now, how: 'absent' }; }
    return null;
  }
}

// everything that can be learned
export function everything(N) {
  const B = new Notebook(N);
  for (const p of N.cast) { for (let t = 0; t < T; t++) B.add(answerTime(N, p, t)); for (const q of N.cast) if (q !== p) B.add(answerPerson(N, p, q)); B.add(answerThing(N, p)); }
  for (let ch = true; ch;) { ch = false; for (const p of N.cast) for (let t = 0; t < T; t++) if (!B.cells[p][t].caught && B.clash(p, t)) ch = B.add(answerCaught(N, p, t)) || ch; }
  return B;
}
// the single most useful thing to ask next, for somebody who already has these answers
const answers = (N) => { const all = []; for (const p of N.cast) { for (let t = 0; t < T; t++) all.push(answerTime(N, p, t)); for (const q of N.cast) if (q !== p) all.push(answerPerson(N, p, q)); all.push(answerThing(N, p)); } return all; };
const run = (N, list) => { const B = new Notebook(N); for (const a of list) B.add(a); return B; };
export function next(N, used, A = answers(N)) {
  let best = null; const base = run(N, used), opts = A.filter((a) => !base.asked.has(Notebook.id(a)));
  for (const p of N.cast) for (let t = 0; t < T; t++) if (!base.cells[p][t].caught && base.cells[p][t].asked && base.clash(p, t)) opts.push(answerCaught(N, p, t));
  for (const a of opts) { const B = run(N, [...used, a]), n = B.suspects().length, S = B.sure(), solid = N.cast.reduce((q, p) => q + S[p].filter(Boolean).length, 0), [x, y] = B.window(); const sc = -n * 20 + solid - (y - x) * 2; if (!best || sc > best.sc) best = { sc, a, n }; }
  return best;
}
// the fewest questions we can find that leave one name (a detective with perfect luck)
export function shortest(N) {
  const A = answers(N); let used = [], left = N.cast.length;
  for (let g = 0; g < 16 && left > 1; g++) { const best = next(N, used, A); if (!best) break; used.push(best.a); left = best.n; }
  if (left > 1) return null;
  for (let i = used.length - 1; i >= 0; i--) { const t = used.filter((_, j) => j !== i); const B = run(N, t); if (t.some((a) => a.kind === 'caught' && !B.cells[a.p][a.t].asked)) continue; if (B.suspects().length === 1) used = t; }
  return used;
}

// a cheap look before the thorough one: could everybody but the thief be placed?
function promising(N) {
  const seen = {}; for (const p of N.cast) seen[p] = Array(T).fill(null);
  for (const p of N.cast) for (let t = 0; t < T; t++) if (!(p === N.thief && t === N.k)) for (const x of sights(N, p, t)) seen[x.who][t] = x.room;
  for (let t = 0; t < T; t++) { const pi = pianoAt(N, t); if (pi && count(N.cast, 'piano') < 3) seen[pi][t] = 'music'; }
  let a = 0, b = T - 1; for (const p of N.cast) for (let t = 0; t < T; t++) if (!N.lie[p][t]) { const s = notices(N, p, t); if (s === 'here') a = Math.max(a, t); if (s === 'gone') b = Math.min(b, t); }
  if (b - a < 3) return false; // at least two half hours to choose between
  for (const p of N.cast) { if (p === N.thief) { if (seen[p][N.k]) return false; continue; } for (let k = a + 1; k < b && k < T - 1; k++) if (!seen[p][k]) { const h = k + 1; if (seen[p][h] === N.X || (!seen[p][h] && !N.cast.some((w) => w !== p && seen[w][h] === N.X && !N.lie[w][h]))) return false; } }
  return true;
}

export function makeNight(seed, opt = {}) {
  // every try starts from its own number, so a try known to work (src/table.js) can be gone to directly
  const from = opt.at || 0;
  for (let g = from; g < from + 30000; g++) {
    const rng = new Rng('night', seed, g), N = draft(rng, opt); if (!N) continue;
    if (!promising(N)) continue;
    const B = everything(N), S = B.suspects(); if (S.length !== 1 || S[0] !== N.thief) continue;
    // the thief must be catchable in a lie, and so must somebody innocent
    const first = new Notebook(N); for (const p of N.cast) { for (let t = 0; t < T; t++) first.add(answerTime(N, p, t)); }
    const liars = N.cast.filter((p) => N.lie[p].some((l, t) => l && first.clash(p, t)));
    if (!liars.includes(N.thief) || liars.length < 2) continue;
    if (first.suspects().length > 3) continue;
    const [a, b] = B.window(); if (b - a + 1 < (opt.wide || 2)) continue; // more than one half hour to worry about
    const way = shortest(N); if (!way || way.length < (opt.min || 5) || way.length > (opt.max || 9)) continue;
    N.seed = seed; N.par = way.length; N.path = way; N.at = g;
    N.b = rng.pick(N.cast.filter((p) => p !== N.thief));
    return N;
  }
  return null;
}
export { T };
