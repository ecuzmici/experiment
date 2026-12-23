import test from 'node:test';
import assert from 'node:assert/strict';
import { LAWS, LAW, applyLaw } from '../src/laws.js';
import { ipa, plain, repair, isV, vowelCount } from '../src/phon.js';
import { buildWorldSync, at } from '../src/world.js';
import { tellWord, tellName, lineage } from '../src/story.js';
import { makeRiddle, judge, forward, pathOf, stressed, same } from '../src/riddle.js';
import { render } from '../src/voice.js';
import * as D from '../src/dmath.js';

const W = (s, x) => ({ s: s.split(' '), x });
const through = (w, ...ids) => ids.reduce((a, id) => applyLaw(LAW[id], a), w).s.join('');

test('real history: the laws turn old words into the words that came of them', () => {
  assert.equal(through(W('w iː t a', 1), 'voice-vv', 'length-gone', 'w-v'), 'vida');            // Latin vīta > Spanish vida
  assert.equal(through(W('k e n t u m', 1), 'k-tsh', 'final-n', 'length-quality'), 'tʃento');   // centum > Italian cento
  assert.equal(through(W('o k t oː', 0), 'kt-tt', 'length-gone'), 'otto');                      // octō > Italian otto
  assert.equal(through(W('o k t oː', 0), 'kt-jt', 'length-gone'), 'ojto');                      // octō > Portuguese oito
  assert.equal(through(W('p e t r a', 1), 'break'), 'pjetra');                                  // petra > Italian pietra
  assert.equal(through(W('s k o l a', 2), 'prothesis'), 'eskola');                              // schola > Old Spanish escola
  assert.equal(through(W('p a t e r', 1), 'grimm-1'), 'faθer');                                 // pater ~ father
  assert.equal(through(W('d e k a', 1), 'grimm-1', 'grimm-2'), 'texa');                         // *deka > Gothic taíhun
  assert.equal(through(W('n a m a', 1), 'open-long', 'great-vowel', 'reduce', 'schwa-final'), 'neːm'); // nama > name
  assert.equal(through(W('m uː s i', 1), 'umlaut', 'apocope', 'unround', 'great-vowel'), 'majs'); // *mūsi > mice
  assert.equal(through(W('b o n', 1), 'nasal-v'), 'bo\u0303');                                  // bon
  assert.equal(through(W('s k i p', 2), 'sk-sh'), 'ʃip');                                       // scip > ship
  assert.equal(through(W('p l aː n u', 2), 'cl-cj', 'length-gone'), 'pjanu');                   // plānum > Italian piano
  assert.equal(through(W('l a m b', 1), 'nd-nn'), 'lam');                                       // lamb
  assert.equal(through(W('p e r e g r i n', 6), 'dissim'), 'pelegrin');                         // peregrīnus > pilgrim
  assert.equal(through(W('k a b a l l u', 3), 'spir-vv', 'll-ly', 'length-quality'), 'kaβaʎo'); // caballus > Spanish caballo
});

test('no law ever leaves a word without a vowel, or changes one it should not', () => {
  const words = ['p a t a', 's t r i k u s', 'a', 'u n', 'k e m p i t i', 'l aː r u', 'm i m i r i', 'kʷ e t w o r e s'].map((s) => ({ s: s.split(' '), x: s.split(' ').findIndex(isV) }));
  for (const l of LAWS) for (const w of words) { const r = applyLaw(l, w); assert.ok(vowelCount(r) >= 1, l.id); assert.ok(isV(r.s[r.x]), `${l.id} lost the stress of ${ipa(w)}`); assert.ok(l.real && l.rule && l.name, l.id); }
  assert.equal(new Set(LAWS.map((l) => l.id)).size, LAWS.length);
  for (const l of LAWS) for (const k of Object.keys(l.after || {})) assert.ok(LAW[k], `${l.id} points at ${k}`);
});

test('the home-made maths agrees with the real thing', () => {
  for (let x = -12; x < 12; x += 0.0317) { assert.ok(Math.abs(D.sin(x) - Math.sin(x)) < 1e-14); assert.ok(Math.abs(D.exp(x) / Math.exp(x) - 1) < 1e-13); if (x > 0) assert.ok(Math.abs(D.log(x) - Math.log(x)) < 1e-13); }
});

const land = buildWorldSync(11);
test('the same number grows the same land', () => {
  const b = buildWorldSync(11), sig = (w) => w.V.map((v) => v.lex.map((n) => (n ? plain(n.w) : '-')).join(' ') + plain(v.name.w)).join('|');
  assert.equal(sig(land), sig(b));
  assert.notEqual(sig(land), sig(buildWorldSync(12)));
});

test('everybody starts with one language, and every village is settled', () => {
  assert.equal(land.census.get(0).langs.length, 1);
  assert.ok(land.census.get(200).langs.length > 4);
  assert.ok(land.V.every((v) => v.lex));
});

test('every word can account for itself: replaying its history gives the word', () => {
  let n = 0;
  for (const v of land.V) {
    const L = lineage(land, v.i, 200);
    v.lex.forEach((node, c) => {
      const st = tellWord(land, v.i, c, 200); if (!node) return;
      assert.ok(st.length >= 1); assert.equal(plain(st[0].w), plain(node.w));
      for (let k = 1; k < st.length; k++) assert.ok(st[k].t <= st[k - 1].t, 'dates run backwards');
      for (let k = 0; k + 1 < st.length; k++) if (st[k].k === 'law') { assert.ok(same(applyLaw(st[k].law, st[k + 1].w), st[k].w), `${plain(st[k + 1].w)} > ${plain(st[k].w)}`); n++; }
    });
    assert.ok(tellName(land, v.i, 200).length >= 1); assert.ok(L.path.length >= 1);
  }
  assert.ok(n > 5000);
});

test('puzzles are fair', () => {
  for (const s of [11, 12, 13]) {
    const w = s === 11 ? land : buildWorldSync(s), o = makeRiddle(w, s);
    assert.ok(o); assert.ok(judge(o, o.root).every((q) => q.ok), 'the true answer passes');
    assert.equal(new Set(o.goal.map((g) => plain(g))).size, 5, 'five different forms');
    for (const g of o.root.s) assert.ok([...o.keys.cons, ...o.keys.vow].includes(g), 'the answer can be typed');
    assert.ok(same(stressed(w, o.root.s), o.root) && stressed(w, o.root.s).x === o.root.x, 'stress is where the rules say');
    o.pick.forEach((i, k) => assert.ok(same(forward(pathOf(w, i), o.root).w, o.goal[k])));
  }
});

test('the voice makes sound, and only sound', () => {
  for (const v of land.V.slice(0, 40)) { const y = render([v.name.w], { f0: 120, tract: 1, rate: 1 }); let e = 0; for (const x of y) { assert.ok(Number.isFinite(x) && Math.abs(x) <= 1); e += x * x; } assert.ok(e / y.length > 1e-4, plain(v.name.w)); }
});

test('every file parses', async () => {
  const { execFileSync } = await import('node:child_process'), { readdirSync } = await import('node:fs');
  for (const f of readdirSync(new URL('../src/', import.meta.url))) execFileSync(process.execPath, ['--check', new URL('../src/' + f, import.meta.url).pathname]);
});
