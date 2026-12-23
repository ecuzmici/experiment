import { h, icon, SOUND } from './dom.js';
import { hash } from './rng.js';
import { makeRiddle, judge, clue, stressed, same } from './riddle.js';
import { repair, isV, plain, plainSeg, segDist } from './phon.js';
import { LAW } from './laws.js';
import { MapView } from './mapview.js';
import { shapes } from './shape.js';
import { speak, voiceFor } from './voice.js';
import { yr } from './story.js';

const DAY0 = Date.UTC(2026, 11, 23);
export const today = (d = new Date()) => Math.max(1, Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - DAY0) / 864e5) + 1);
const seedOf = (n) => 1000 + (hash('daily word', n) % 90000);
const KEY = 'unattested.puzzle';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
const save = (n, v) => { try { const a = load(); a[n] = v; const ks = Object.keys(a).sort((x, y) => (a[y].at || 0) - (a[x].at || 0)); for (const k of ks.slice(60)) delete a[k]; localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) { /* private window: play on without it */ } };

let cur = null, token = 0;
export async function showPuzzle(el, args, grow) {
  const t = today(); let n = parseInt(args[0], 10) || t; if (n > t && n < 10000) n = t; if (n < 1) n = 1;
  if (cur && cur.n === n && el.childNodes.length) { cur.map && cur.map.resize(); return; }
  const my = ++token; cur = { n };
  const state = h('p.sub', { role: 'status' }, 'Growing the land it comes from…');
  el.replaceChildren(h('div.wrap', null, h('h1', null, n >= 10000 ? 'A lost word' : n === t ? 'Today’s lost word' : 'A lost word'), state));
  const seed = seedOf(n);
  const W = await grow(seed, (s) => { if (my === token && s.stage === 'history' && s.tick % 10 === 0) state.textContent = `Growing the land it comes from. Year ${yr(s.tick)}…`; }, (s) => s.stage === 'ready');
  if (my !== token) return;
  const o = makeRiddle(W, seed); cur = { n, W, o };
  draw(el, n, W, o, seed);
}

// which of your letters are wrong, by lining the two words up
function wrong(a, b) {
  const got = a.map(plainSeg), goal = b.map(plainSeg), sd = (i, j) => (got[i] === goal[j] ? 0 : 0.3 + segDist(a[i], b[j]));
  const n = got.length, m = goal.length, D = [], G = 0.62;
  for (let i = 0; i <= n; i++) { D.push([]); for (let j = 0; j <= m; j++) D[i][j] = i === 0 ? j * G : j === 0 ? i * G : Math.min(D[i - 1][j - 1] + sd(i - 1, j - 1), D[i - 1][j] + G, D[i][j - 1] + G); }
  const bad = new Set(); let i = n, j = m;
  while (i > 0 || j > 0) { if (i > 0 && j > 0 && Math.abs(D[i][j] - (D[i - 1][j - 1] + sd(i - 1, j - 1))) < 1e-9) { if (got[i - 1] !== goal[j - 1]) bad.add(i - 1); i--; j--; } else if (i > 0 && Math.abs(D[i][j] - (D[i - 1][j] + G)) < 1e-9) { bad.add(i - 1); i--; } else j--; }
  return bad;
}

function draw(el, n, W, o, seed) {
  const saved = load()[n] || {}, st = { tries: saved.tries || [], done: !!saved.done, gave: !!saved.gave, clues: saved.clues || 0, g: [], sel: -1, open: -1 };
  const keep = () => save(n, { tries: st.tries, done: st.done, gave: st.gave, clues: st.clues, at: Date.now() });
  const say = (w, i) => speak([w], voiceFor(W.seed, i));
  if (st.tries.length) st.g = st.tries[st.tries.length - 1].slice();
  const cv = h('canvas', { role: 'img', 'aria-label': 'Map with the five places marked' }), rows = h('ol.pz-rows'), tiles = h('div.tiles', { 'aria-live': 'polite', 'aria-label': 'Your guess' }), log = h('div.pz-log'), clues = h('div'), end = h('div'), msg = h('p.pz-msg', { role: 'status' });
  const run = h('button.btn.mag', { on: { click: submit } }, 'Run it 4,000 years');
  const kb = h('div.kb', null, [o.keys.cons, o.keys.vow].map((ks, k) => h('div.kr', { style: `--n:${((n) => (n <= 9 ? n : Math.ceil(n / 2)))(ks.length + k)}` }, ks.map((g) => h('button', { on: { click: () => type(g) }, 'aria-label': plainSeg(g) }, plainSeg(g))), k ? h('button.bk', { 'aria-label': 'Delete', on: { click: back } }, icon('M7 4h11v12H7L2 10zM10 8l4 4M14 8l-4 4')) : null)));
  const comp = h('div.comp', null, h('div.wrap', null, h('div.guess', null, h('span.star', { 'aria-hidden': 'true' }, '*'), tiles, run), kb));
  const map = h('div.pz-map', null, cv);
  el.replaceChildren(h('div.wrap', null,
    h('h1', null, h('span.pz-k', null, n >= 10000 ? 'A lost word for' : n === today() ? 'Today’s lost word for' : `Lost word no. ${n}, for`), ' ', o.gloss),
    h('p.lede', null, `Five places, five words for “${o.gloss}”. All five were one word 4,000 years ago, and nobody wrote it down. What was it?`),
    h('div.pz-head', null, h('span', null, 'They say'), h('span', null, 'Yours became')), rows, msg, log, clues, end, map,
    h('details.pz-how', null, h('summary', null, 'How to think about it'), h('p', null, 'Guess the old word and run it. It goes through every sound change each place really went through, in order. If it comes out right in all five, you have it.'), h('p', null, 'Words mostly wear down, so the longest form is a good place to start. When one letter comes out wrong, tap your result to see which change did it.'), h('p', null, `In the old language the stress fell on the ${W.proto.stress === 'first' ? 'first' : 'second-to-last'} vowel.`))), comp);

  const mv = new MapView(cv, { tap: (i) => { const k = o.pick.indexOf(i); if (k >= 0) say(o.goal[k], i); } });
  mv.marks = o.pick; mv.quiet = true; mv.setShapes(shapes(W.land), W.land); mv.setWorld(W); cur.map = mv;

  function type(g) { if (st.done) return; if (st.sel >= 0) { st.g[st.sel] = g; st.sel = -1; } else if (st.g.length < 9) st.g.push(g); paint(); }
  function back() { if (st.done) return; if (st.sel >= 0) { st.g.splice(st.sel, 1); st.sel = -1; } else st.g.pop(); paint(); }
  function submit() {
    if (st.done) return; msg.textContent = '';
    let w = stressed(W, st.g);
    if (!w || st.g.length < 2) { msg.textContent = 'A word needs at least two sounds, and one of them has to be a vowel.'; return; }
    const r = repair(w);
    if (!same(r, w)) { const was = plain(w); st.g = r.s.slice(); w = r; msg.textContent = `Nobody could keep saying ${was}. It would have settled into ${plain(r)}, so that is what we ran.`; }
    const k = st.g.join(' ');
    if (!st.tries.some((q) => q.join(' ') === k)) st.tries.push(st.g.slice()); else st.tries.push(...st.tries.splice(st.tries.findIndex((q) => q.join(' ') === k), 1));
    st.sel = -1; st.open = -1;
    if (judge(o, w).every((q) => q.ok)) st.done = true;
    keep(); paint();
    if (st.done) requestAnimationFrame(() => end.scrollIntoView({ block: 'center', behavior: 'smooth' }));
  }
  function paint() {
    tiles.replaceChildren(...st.g.map((g, i) => h('button', { class: i === st.sel ? 'sel' : '', 'aria-pressed': String(i === st.sel), 'aria-label': `${plainSeg(g)}, tap to change`, on: { click: () => { st.sel = st.sel === i ? -1 : i; paint(); } } }, plainSeg(g))), st.done ? '' : h('i.car', { class: st.sel >= 0 ? 'off' : '' }));
    run.disabled = st.done || !st.g.length; comp.hidden = st.done;
    const last = st.tries[st.tries.length - 1], res = last ? judge(o, stressed(W, last)) : null;
    rows.replaceChildren(...o.places.map((p, k) => {
      const r = res && res[k]; const bad = r && !r.ok ? wrong(r.got.s, o.goal[k].s) : null;
      const row = h('li', { class: r ? (r.ok ? 'ok' : 'no') : '' }, h('span.num', null, String(k + 1)),
        h('div', null, h('button.say', { 'aria-label': `Hear ${plain(o.goal[k])}`, on: { click: () => say(o.goal[k], p.i) } }, h('span.w', null, plain(o.goal[k])), icon(SOUND)), h('small', null, `${p.name}, ${p.lang}`)),
        r ? h('button.res', { 'aria-expanded': String(st.open === k), on: { click: () => { st.open = st.open === k ? -1 : k; paint(); } } }, h('span.w', null, r.got.s.map((g, i) => (bad && bad.has(i) ? h('b', null, plainSeg(g)) : plainSeg(g)))), h('small', null, r.ok ? 'matches' : 'why?')) : h('span.res.none', null, '–'));
      if (r && st.open === k) row.append(h('ol.trail', null, r.steps.map((s) => h('li', null, h('span.w', null, (s.e ? '' : '*') + plain(s.w)), h('small', null, s.e ? `${LAW[s.e.law].name}, ${yr(s.t)}` : 'your word, year 0')))));
      return row;
    }));
    log.replaceChildren(...(st.tries.length > 1 || (st.done && st.tries.length) ? [h('p.sub', null, 'Your guesses'), h('div.forms', null, st.tries.map((q) => { const j = judge(o, stressed(W, q)).filter((x) => x.ok).length; return h('button', { on: { click: () => { if (st.done) return; st.g = q.slice(); st.sel = -1; st.tries.push(...st.tries.splice(st.tries.indexOf(q), 1)); paint(); } } }, h('span.w', null, '*' + q.map(plainSeg).join('')), h('span.n', null, `${j}/5`)); }))] : []));
    const cs = []; for (let k = 0; k < st.clues; k++) { const c = clue(W, o, k); if (c) cs.push(c); }
    clues.replaceChildren(...cs.map((c) => h('div.clue', null, h('p', null, 'Another old word from the same five places, already solved: ', h('span.w', null, '*' + plain(c.root)), ` “${c.gloss}”.`), h('ol', null, c.forms.map((f, k) => h('li', null, h('span.num', null, String(k + 1)), h('span.w', null, plain(f))))))),
      st.done ? '' : h('div.btns', null, st.clues < 3 && clue(W, o, st.clues) ? h('button.btn', { on: { click: () => { st.clues++; keep(); paint(); } } }, st.clues ? 'Another clue' : 'Give me a clue') : null, st.tries.length >= 4 ? h('button.btn', { on: { click: () => { st.done = st.gave = true; keep(); paint(); } } }, 'Show me the answer') : null));
    if (st.done) {
      const w = last && stressed(W, last), exact = w && same(w, o.root), tn = st.tries.length;
      const tries = `${tn} guess${tn === 1 ? '' : 'es'}${st.clues ? ` and ${st.clues} clue${st.clues > 1 ? 's' : ''}` : ''}`;
      const url = location.origin + location.pathname + '#/puzzle/' + n;
      const line = st.gave ? `Unattested no. ${n}: I gave up on the lost word for “${o.gloss}”. ${url}` : `Unattested${n < 10000 ? ' no. ' + n : ''}: I worked out the lost word for “${o.gloss}” in ${tries}. ${url}`;
      const cp = h('button.btn', { on: { click: async () => { try { if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ text: line }); else { await navigator.clipboard.writeText(line); cp.textContent = 'Copied'; } } catch (e) { /* changed their mind */ } } } }, 'Share');
      end.replaceChildren(h('div.solved', null, h('p.ans', null, h('span.w', null, '*' + plain(o.root)), h('button.say', { 'aria-label': 'Hear it', on: { click: () => say(o.root, W.home) } }, icon(SOUND))),
        h('p.lede', null, st.gave ? `That was their word for “${o.gloss}”. Nobody had said it for thousands of years.` : exact ? `That is it exactly, in ${tries}. Nobody had said it for thousands of years.` : `Yours, *${plain(w)}, comes out right in all five places, so no one could prove you wrong. What they really said was *${plain(o.root)}. Solved in ${tries}.`),
        h('div.btns', null, h('a.btn.mag', { href: '#/puzzle/' + (10000 + Math.floor(Math.random() * 89999)) }, 'Another word'), h('a.btn', { href: `#/${seed}/word/${o.id}` }, 'See it on the map'), cp),
        n < 10000 ? h('p.sub', { style: 'margin-top:12px' }, 'There is a new one every day.') : null));
    } else end.replaceChildren();
  }
  paint();
  cur.key = (e) => { if (document.body.dataset.view !== 'puzzle' || e.metaKey || e.ctrlKey || e.altKey) return; if (e.key === 'Backspace') { back(); e.preventDefault(); } else if (e.key === 'Enter' && !(e.target.closest && e.target.closest('button,a,summary'))) submit(); else { const g = [...o.keys.cons, ...o.keys.vow].find((q) => plainSeg(q) === e.key.toLowerCase()); if (g) type(g); } };
}
window.addEventListener('keydown', (e) => cur && cur.key && cur.key(e));
