import test from 'node:test';
import assert from 'node:assert/strict';
import { makeNight, Notebook, answerTime, answerPerson, answerThing, answerCaught } from '../src/night.js';
import { say, ask, opening, motive, was } from '../src/talk.js';
import { SLOTS } from '../src/house.js';
import { Rng } from '../src/rng.js';
import { nightFor, OTHER } from '../src/calendar.js';
import { NIGHTS } from '../src/table.js';

const count = +(process.env.NIGHTS || 24);
const nights = [nightFor('small'), ...Array.from({ length: count }, (_, i) => nightFor(String(i + 1))), ...Array.from({ length: count }, (_, i) => nightFor('r' + (i + 1)))];

test('every seed makes a night, and always the same one', () => {
  for (const N of nights) assert.ok(N);
  const again = nightFor('2'); assert.deepEqual(again.loc, nights[2].loc); assert.equal(again.thief, nights[2].thief);
  assert.equal(nights[1].thing, 'star'); assert.equal(nights[1].eve.id, 'christmas');
});

// ask in a random order, catching people out as contradictions turn up, and check that nothing the notebook calls certain is ever false
test('the notebook never states anything untrue, whatever order you ask in', () => {
  for (const N of nights) for (let r = 0; r < 4; r++) {
    const R = new Rng(N.seed + ':' + r), B = new Notebook(N), qs = [];
    for (const p of N.cast) { for (let t = 0; t < SLOTS; t++) qs.push(() => answerTime(N, p, t)); for (const q of N.cast) if (q !== p) qs.push(() => answerPerson(N, p, q)); qs.push(() => answerThing(N, p)); }
    let n = 0; for (const q of R.shuffle(qs)) { B.add(q()); n++;
      if (n % 5 && n < qs.length) continue;
      if (R.chance(0.6)) for (const p of N.cast) for (let t = 0; t < SLOTS; t++) if (B.clash(p, t) && !B.cells[p][t].caught && R.chance(0.5)) B.add(answerCaught(N, p, t));
      const S = B.sure(), [a, z] = B.window(), sus = B.suspects();
      for (const p of N.cast) for (let t = 0; t < SLOTS; t++) if (S[p][t]) assert.equal(S[p][t], N.loc[p][t], `${N.seed}: ${p} at ${t} after ${n}`);
      assert.ok(a <= N.k && N.k <= z, `${N.seed}: window ${a}-${z}, taken at ${N.k}`);
      assert.ok(sus.includes(N.thief), `${N.seed}: the thief was ruled out after ${n}`);
    }
    assert.deepEqual(B.suspects(), [N.thief], `${N.seed}: asking everything must leave one person`);
  }
});

test('a contradiction always has a liar in it', () => {
  for (const N of nights) { const B = new Notebook(N); for (const p of N.cast) for (let t = 0; t < SLOTS; t++) B.add(answerTime(N, p, t));
    for (const p of N.cast) for (let t = 0; t < SLOTS; t++) { const c = B.clash(p, t); if (!c) continue; const lying = (q) => { const cl = B.cells[q][t].claims; return cl.length && cl[cl.length - 1].room !== N.loc[q][t]; }; assert.ok(lying(p) || (c.how === 'absent' && lying(c.by)), `${N.seed}: ${p} ${t} ${JSON.stringify(c)}`); } }
});

test('the shortest path given really ends with the thief', () => {
  for (const N of nights) { const B = new Notebook(N); for (const a of N.path) B.add(a); assert.deepEqual(B.suspects(), [N.thief]); assert.ok(N.par <= 24); }
});

test('nobody says anything with a hole in it', () => {
  const bad = /undefined|null|NaN|\{|\}|\[object| ,| \.|\.\.(?!\.)|  |^\s|\s$|^[a-z]/;
  for (const N of nights) {
    const all = [motive(N), ...N.secrets.map((s) => was(s)[0].toUpperCase() + was(s).slice(1)), ...opening(N).lines, opening(N).title];
    for (const p of N.cast) { const A = [answerThing(N, p)]; for (let t = 0; t < SLOTS; t++) A.push(answerTime(N, p, t), answerCaught(N, p, t)); for (const q of N.cast) if (q !== p) A.push(answerPerson(N, p, q)); for (const a of A) all.push(say(N, a), a.kind === 'caught' ? 'x'.toUpperCase() : ask(N, a)); }
    for (const s of all) assert.ok(typeof s === 'string' && !bad.test(s), `${N.seed}: ${JSON.stringify(s)}`);
  }
});

test('the table points straight at good nights', { skip: NIGHTS.length < 10 }, () => {
  assert.equal(nightFor('small').at, NIGHTS[0]);
  for (const n of [1, 2, 5, 30, 100, 200, 365, NIGHTS.length - 1]) assert.equal(nightFor(String(n)).at, NIGHTS[n], 'night ' + n);
  for (let i = 1; i <= OTHER; i += 60) assert.ok(nightFor('r' + i));
});
