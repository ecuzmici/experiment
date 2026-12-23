import { h, $, rgb, icon, SOUND, cap } from './dom.js';
import { buildWorld, TICKS, STEP, SLICE, at } from './world.js';
import { shapes } from './shape.js';
import { MapView } from './mapview.js';
import { CONCEPTS, CI } from './lexicon.js';
import { LAW } from './laws.js';
import { plain, ipa, nameOf } from './phon.js';
import { tellWord, tellName, tell, etyma, originLine, langOf, placeName, yr, lineage } from './story.js';
import { speak, voiceFor, hush } from './voice.js';
import { lexDist } from './history.js';
import { showPuzzle } from './puzzle.js';
import { showAbout } from './about.js';
import { tree } from './tree.js';

export const HOME_SHEET = 784;
const S = { from: -1, walk: null, seed: null, W: null, t: TICKS, place: -1, concept: null, law: null, panel: null, playing: false, wide: false };
const body = document.body, mapEl = $('map'), panel = $('panel'), inn = $('panelin');
const still = matchMedia('(prefers-reduced-motion: reduce)');
const wideQ = matchMedia('(min-width: 900px)');

const map = new MapView($('canvas'), {
  tap(i) { if (S.from >= 0 && i >= 0 && S.W && i !== S.from && at(S.W.V[i], S.t)) { const a = S.from; S.from = -1; hint(''); openWalk(route2(a, i)); return; } S.from = -1; endWalk(); stop(); hint(''); if (i < 0 || !S.W) { if (S.panel && !wideQ.matches) closePanel(); return; } if (!at(S.W.V[i], S.t)) { hint('Nobody lives here yet'); return; } openPlace(i); },
  touch() { if (S.auto) stop(); },
  hover(i) { $('canvas').style.cursor = i >= 0 && S.W && at(S.W.V[i], S.t) ? 'pointer' : 'grab'; },
});

// ---------------------------------------------------------------- growing a land
let run = 0;
const breathe = (() => { const c = new MessageChannel(), q = []; c.port1.onmessage = () => q.shift()(); return () => new Promise((f) => { q.push(f); c.port2.postMessage(0); }); })();
export async function grow(seed, onStep, stopEarly) {
  const g = buildWorld(seed); let last = performance.now(), W = null;
  for (;;) {
    const r = g.next();
    if (r.done) return r.value;
    if (onStep) onStep(r.value);
    if (stopEarly && stopEarly(r.value)) return r.value.W;
    if (performance.now() - last > 14) { await breathe(); last = performance.now(); }
  }
}
async function openSheet(seed, then) {
  const my = ++run; stop();
  S.seed = seed; S.W = null; S.place = -1; S.law = null; S.concept = null; map.W = null; map.sel = -1; map.law = null; map.mode = 'langs';
  S.t = TICKS; year(0, true); closePanel(true); layer(); inn.replaceChildren();
  $('play').disabled = true;
  const W = await grow(seed, (s) => {
    if (my !== run) return;
    if (s.stage === 'land' && s.land) { map.setShapes(shapes(s.land), s.land); hint(''); }
    if (s.stage === 'history') { yearText(s.tick, 'growing'); setF(s.tick); }
    if (s.stage === 'ready') { S.W = s.W; map.setWorld(s.W); $('play').disabled = false; S.t = TICKS; year(TICKS); }
  });
  if (my !== run) return;
  S.W = W; map.setWorld(W); $('play').disabled = false; layer(); if (S.panel === 'land') openLand(true);
  if (then) then(W);
}

// ---------------------------------------------------------------- time
const slider = $('year');
function setF(t) { slider.style.setProperty('--f', (t / TICKS) * 100 + '%'); }
function yearText(t, note) {
  const c = S.W && map.census(t);
  const n = c ? c.langs.length : 0;
  $('yearout').replaceChildren(h('b', null, yr(t)), note || (n ? `${n} language${n > 1 ? 's' : ''}` : 'year'));
}
function year(t, quiet) {
  S.t = map.t = t; slider.value = Math.round(t); setF(t); yearText(t, quiet ? ' ' : undefined);
  slider.setAttribute('aria-valuetext', 'year ' + yr(t)); map.draw();
}
let raf = 0;
function stop() { cancelAnimationFrame(raf); S.playing = S.auto = false; $('play').firstElementChild.firstElementChild.setAttribute('d', 'M5 3l12 7-12 7z'); $('play').setAttribute('aria-label', 'Play the 4,000 years'); }
function play(from, to, ms, done) {
  stop(); if (!S.W) return; S.playing = true; $('play').firstElementChild.firstElementChild.setAttribute('d', 'M4 3h4v14H4zM12 3h4v14h-4z'); $('play').setAttribute('aria-label', 'Pause');
  const t0 = performance.now();
  const step = (now) => {
    const f = Math.min(1, (now - t0) / ms), t = from + (to - from) * f; year(t);
    if (S.panel === 'place' && Math.floor(f * 40) !== step.k) { step.k = Math.floor(f * 40); }
    if (f < 1) raf = requestAnimationFrame(step); else { stop(); refresh(); if (done) done(); }
  };
  raf = requestAnimationFrame(step);
}
slider.addEventListener('input', () => { stop(); hint(''); year(+slider.value); });
slider.addEventListener('change', () => { refresh(); sync(); });
$('play').addEventListener('click', () => { if (S.playing) { stop(); refresh(); return; } hint(''); const a = S.t >= TICKS - 1 ? 0 : S.t; play(a, TICKS, still.matches ? 6000 : 15000 * (1 - a / TICKS) + 600); });
$('zin').addEventListener('click', () => map.zoomAt(map.w / 2, map.h / 2, 1.6));
$('zout').addEventListener('click', () => map.zoomAt(map.w / 2, map.h / 2, 1 / 1.6));

// ---------------------------------------------------------------- small talk
let hintT = 0;
function hint(txt, ms = 3200) { const e = $('hint'); clearTimeout(hintT); if (!txt) { e.classList.remove('show'); return; } e.textContent = txt; e.classList.add('show'); hintT = setTimeout(() => e.classList.remove('show'), ms); }

export function sayBtn(w, i, W, inner) {
  return h('button.say', { on: { click: (e) => { e.stopPropagation(); speak([w], voiceFor(W ? W.seed : 0, i)); } }, 'aria-label': `Hear ${plain(w)}` }, inner || h('span.w', null, plain(w)), icon(SOUND));
}
const swatch = (c) => h('i.sw', { style: `background:${rgb(c)}` });

// ---------------------------------------------------------------- what the map shows
function layer() {
  const el = $('layer');
  if (!S.W) { el.replaceChildren(); return; }
  const kids = [];
  if (S.law) kids.push(h('button.chip.on', { on: { click: () => openLaw(S.law) } }, LAW[S.law.law].name), h('button.chip.x', { 'aria-label': 'Stop showing this sound change', on: { click: () => { S.law = map.law = null; layer(); map.draw(); if (S.panel === 'law') openLand(); sync(); } } }, '×'));
  else if (S.concept !== null) kids.push(h('button.chip', { on: { click: () => openPicker() } }, 'The word for ', h('b', null, CONCEPTS[S.concept].gloss), h('i.caret')), h('button.chip.x', { 'aria-label': 'Back to language names', on: { click: () => { setConcept(null); if (S.panel === 'word' || S.panel === 'pick') openLand(); } } }, '×'));
  else kids.push(h('button.chip', { on: { click: () => openPicker() } }, 'Languages', h('i.caret')));
  if (!wideQ.matches && !S.law && S.concept === null) kids.push(h('button.chip', { on: { click: () => openLand() } }, 'This land'));
  el.replaceChildren(...kids);
}
function setConcept(c) { S.concept = c; S.law = map.law = null; map.mode = c === null ? 'langs' : 'word'; map.concept = c; layer(); map.draw(); sync(); }
function showLaw(e) { S.law = map.law = e; S.concept = null; map.mode = 'langs'; layer(); map.draw(); }

// ---------------------------------------------------------------- the panel
function openPanel(kind, ...kids) {
  if (kind !== 'walk') endWalk();
  const was_ = S.panel; S.panel = kind; const was = mapEl.classList.contains('open');
  inn.replaceChildren(h('div', null, kids)); inn.scrollTop = 0;
  mapEl.classList.add('open'); if (!was || (kind !== was_ && (kind === 'word' || kind === 'law' || kind === 'walk'))) panel.style.setProperty('--ph', '58%');
  pads();
}
function pads() { if (wideQ.matches) { map.pad = { t: 0, r: 0, b: 0, l: 0 }; return; } const o = mapEl.classList.contains('open'); const bar = document.querySelector('.time').offsetHeight; map.pad = { t: 46, r: 0, l: 0, b: o ? Math.max(0, panel.offsetHeight - bar) : 0 }; }
function closePanel(quiet) {
  endWalk();
  mapEl.classList.remove('open'); S.panel = null; S.place = -1; map.sel = -1; pads(); if (!quiet && map.S) { map.fit(true); sync(); }
  if (wideQ.matches && !quiet && S.W) openLand();
}
const closeBtn = () => h('button.close', { 'aria-label': 'Close', on: { click: () => closePanel() } }, '×');
{ // drag the grip
  let y0 = 0, h0 = 0, on = false, mv = 0;
  const g = $('grip');
  g.addEventListener('pointerdown', (e) => { on = true; mv = 0; y0 = e.clientY; h0 = panel.offsetHeight; g.setPointerCapture(e.pointerId); panel.classList.add('drag'); });
  g.addEventListener('pointermove', (e) => { if (!on) return; mv = e.clientY - y0; panel.style.setProperty('--ph', Math.max(60, Math.min(mapEl.offsetHeight - 40, h0 - mv)) + 'px'); });
  const up = () => { if (!on) return; on = false; panel.classList.remove('drag'); const f = panel.offsetHeight / mapEl.offsetHeight; if (Math.abs(mv) < 5) { panel.style.setProperty('--ph', f > 0.75 ? '58%' : '92%'); } else if (f < 0.32) closePanel(); else panel.style.setProperty('--ph', f > 0.72 ? '92%' : '58%'); setTimeout(pads, 330); };
  g.addEventListener('pointerup', up); g.addEventListener('pointercancel', up);
}
function refresh() { if (S.panel === 'place') openPlace(S.place, true); else if (S.panel === 'word') openWord(S.concept, true); else if (S.panel === 'land') openLand(true); }

// ---- the land as a whole
function openLand(keep) {
  const W = S.W; if (!W) return; const top = keep ? inn.scrollTop : 0;
  S.place = -1; map.sel = -1;
  const c = map.census(S.t), laws = W.events.filter((e) => e.type === 'law').sort((a, b) => b.reach - a.reach);
  let shown = 10;
  const lawList = h('ul'), drawLaws = () => { lawList.replaceChildren(...laws.slice(0, shown).map((e) => h('li', null, h('button.row', { on: { click: () => openLaw(e) } }, h('span', null, LAW[e.law].name), h('span.n', null, `${e.reach || 'no'} place${e.reach === 1 ? '' : 's'}, from ${yr(e.t)}`)))), shown < laws.length ? h('li', null, h('button.btn', { style: 'margin-top:14px', on: { click: () => { shown = laws.length; drawLaws(); } } }, `All ${laws.length} sound changes`)) : null); };
  drawLaws();
  const dead = (W.dead || []).filter((d) => d.t <= S.t).sort((a, b) => b.villages.length - a.villages.length);
  const input = h('input', { type: 'number', inputmode: 'numeric', min: 1, max: 999999, value: S.seed, 'aria-label': 'Sheet number', id: 'sheetno' });
  const goTo = () => { const n = Math.max(1, Math.min(999999, Math.floor(+input.value) || 1)); location.hash = '#/' + n; };
  openPanel('land',
    h('div.head', null, h('div', null, h('p.big', null, 'Nobody ever spoke these languages')), wideQ.matches ? null : closeBtn()),
    h('p.lede', null, 'Four thousand years ago, one village on this land had one language. Its people spread out and their speech kept changing: a sound here, a word there. Each new habit travelled from place to place until it met a mountain, or people stopped copying it.'),
    h('p.lede', null, 'Tap any place to hear it and see where its words came from. Or go on foot, and listen to one word change from village to village.'),
    h('div.btns', null, h('button.btn.mag', { on: { click: () => openWalk(longWalk()) } }, 'Walk across the land')),
    h('h2', null, 'Reading the map'),
    h('ul.key', null,
      h('li', null, h('i', { style: `background:linear-gradient(90deg,${[0, 1, 2, 3].map((k) => { const l = c.langs[k] || c.langs[0], s = at(W.V[l.seat], S.t); return `${rgb(s.rgb)} ${k * 25}% ${k * 25 + 25}%`; }).join(',')})` }), 'Colour is shared history. Places that went through the same sound changes match.'),
      h('li', null, h('i', { style: 'height:0;border-top:4px solid var(--ink)' }), 'A heavy line means many words change when you step across it.'),
      h('li', null, h('i', { style: 'height:0;border-top:1px solid var(--ink)' }), 'A thin line means neighbours who still understand each other.')),
    h('h2', null, c.langs.length === 1 ? 'One language' : `${c.langs.length} languages`, h('small', null, `in the year ${yr(S.t)}`)),
    h('ul', null, c.langs.map((l) => { const s = at(W.V[l.seat], S.t); return h('li', null, h('button.row', { on: { click: () => openPlace(l.seat) } }, h('span', null, swatch(s.rgb), h('b', { style: 'font-weight:600' }, l.name), l.nameConcept ? h('span.n', null, `  their word for “${CONCEPTS[CI[l.nameConcept]].gloss}”`) : null), h('span.n', null, `${l.n} place${l.n > 1 ? 's' : ''}`))); })),
    W.done ? [h('h2', null, 'How they split', h('small', null, 'thicker means more places')), tree(W, Math.max(320, Math.min(420, inn.clientWidth - (wideQ.matches ? 56 : 36) || 354)), openPlace), W.dead.length ? h('p.sub', null, 'A cross marks a language that died out.') : null] : null,
    dead.length ? [h('h2', null, 'Gone'), h('p.sub', null, 'Their speakers’ children grew up speaking something else.'), h('ul', null, dead.map((d) => h('li', null, h('button.row', { on: { click: () => { year(Math.max(0, d.at)); openPlace(d.last); sync(); } } }, h('span', null, h('b', { style: 'font-weight:600' }, d.name), h('span.n', null, `  last heard in ${placeName(W, d.last, d.t)}`)), h('span.n', null, yr(d.t))))))] : null,
    h('h2', null, 'Sound changes', h('small', null, 'widest first')), lawList,
    h('h2', null, 'Another land'),
    h('p', null, `This is sheet ${S.seed}. Every number is a different land, and it is the same one for everybody.`),
    h('div.sheetno', null, input, h('button.btn', { on: { click: goTo } }, 'Open')),
    h('div.btns', null, h('button.btn.mag', { on: { click: () => { location.hash = '#/' + (1 + Math.floor(Math.random() * 99999)); } } }, 'Grow a new land')));
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') goTo(); });
  if (keep) inn.scrollTop = top; else if (!wideQ.matches && map.S) map.fit(true);
  map.draw(); sync();
}

// ---- one place
function openPlace(i, keep) {
  const W = S.W, v = W.V[i], s = at(v, S.t); if (!s) { if (keep) closePanel(); return; }
  const top = keep ? inn.scrollTop : 0;
  const first = S.panel !== 'place';
  S.place = i; map.sel = i;
  const lang = langOf(W, i, S.t), nm = nameOf(s.name.w), say = (ws) => speak(ws, voiceFor(W.seed, i));
  const c = S.concept !== null ? S.concept : (S.last ?? tellingWord(W, i, S.t));
  const words = { river: s.lex[CI.river], name: s.lex[CI.name], remember: s.lex[CI.remember] };
  const order = { SOV: ['river', 'name', 'remember'], SVO: ['river', 'remember', 'name'], VSO: ['remember', 'river', 'name'] }[s.order];
  const G = { river: 'the river', name: 'its name', remember: 'remembers' };
  const coreEl = h('div');
  const show = (cc, byHand) => { if (byHand) S.last = cc; coreEl.replaceChildren(coreOf(tellWord(W, i, cc, S.t), cc, i)); for (const b of list.querySelectorAll('button')) b.setAttribute('aria-pressed', b.dataset.c === String(cc)); };
  const list = h('div.words', null, CONCEPTS.map((q) => { const n = s.lex[q.i]; return h('button', { 'data-c': q.i, on: { click: () => { show(q.i, true); if (S.concept !== null) setConcept(q.i); coreHead.scrollIntoView({ block: 'start', behavior: still.matches ? 'auto' : 'smooth' }); if (n) say([n.w]); } } }, h('small', null, q.label), n ? h('span.w', null, plain(n.w)) : h('span.sub', null, 'no word yet')); }));
  const coreHead = h('h2');
  const nameSteps = tellName(W, i, S.t), coin = nameSteps[nameSteps.length - 1], coined = nameSteps.find((q) => q.k === 'name') || coin;
  const settler = v.from >= 0 ? placeName(W, v.from, v.born) : null;
  openPanel('place',
    h('div.head', null, h('div', null, h('p.big', null, sayBtn(s.name.w, i, W, h('span', null, nm)))), closeBtn()),
    h('p.sub', null, lang ? [swatch(s.rgb), `Speaks ${lang.name}. `] : null, v.from >= 0 ? [`Settled in ${yr(v.born)} from `, h('button', { on: { click: () => { openPlace(v.from); } } }, placeName(W, v.from, S.t)), '.'] : 'The first village. Everything here began with it.'),
    h('p', { style: 'margin-top:8px' }, coined.parts ? [`The name was once “${coined.title.replace(/^Named “|”$/g, '')}”`, plain(coined.w) !== plain(s.name.w) ? [', said ', h('span.w', null, plain(coined.w)), '.'] : '.'] : null),
    h('h2', null, 'Said here'),
    h('div.phrase', null, order.map((k) => words[k] ? h('button', { on: { click: () => say([words[k].w]) } }, h('span.w', null, plain(words[k].w)), h('small', null, G[k])) : null)),
    h('button.btn.phrase-say.say', { on: { click: () => say(order.map((k) => words[k]).filter(Boolean).map((n) => n.w)) } }, 'Hear the sentence', icon(SOUND)),
    ' ', h('button.btn.phrase-say', { on: { click: () => { S.from = i; hint('Now tap where to walk to', 6000); if (!wideQ.matches) { mapEl.classList.remove('open'); S.panel = null; pads(); map.fit(true); } } } }, 'Walk from here'),
    coreHead, coreEl,
    h('h2', null, 'Counting'),
    h('div.count', null, ['one', 'two', 'three', 'four', 'five'].map((q, k) => s.lex[CI[q]] ? h('span', null, h('small', null, String(k + 1)), h('span.w', null, plain(s.lex[CI[q]].w))) : null)),
    h('button.btn.phrase-say.say', { on: { click: () => say(['one', 'two', 'three', 'four', 'five'].map((q) => s.lex[CI[q]].w)) } }, 'Hear them count', icon(SOUND)),
    h('h2', null, `The name ${nm}`), coreOf(nameSteps, null, i),
    Object.keys(s.rivers).slice(0, 2).map((r) => { const st = tell(W, s.rivers[r], i, S.t); return [h('h2', null, `The river ${nameOf(s.rivers[r].w)}`), h('p.sub', null, 'River names are often the oldest words on a map. Nobody here knows what this one means.'), coreOf(st, null, i)]; }),
    h('h2', null, 'All the words', h('small', null, 'tap one for its history')), list);
  coreHead.append('Where a word came from');
  show(c);
  if (keep) inn.scrollTop = top;
  else if (!wideQ.matches) requestAnimationFrame(() => { pads(); map.reveal(i, first ? 1.7 : 1); });
  map.draw(); sync();
}

// open on a word with something to say for itself
function tellingWord(W, i, t) {
  let b = CI.water, bs = -1;
  for (const q of CONCEPTS) { const st = tellWord(W, i, q.i, t); if (!st || st.length > 9) continue; const s = st.length + (st.some((x) => x.k === 'shift') ? 4 : 0) + (st.some((x) => x.k === 'compound' && x.real) ? 2 : 0) + (st[st.length - 1].root ? 1.5 : 0) - 0.4 * st.filter((x) => x.k === 'passed').length; if (s > bs) { bs = s; b = q.i; } }
  return b;
}
function coreOf(steps, c, i) {
  const W = S.W;
  if (!steps || !steps.length) return h('p', null, c !== null ? `No word for ${CONCEPTS[c].gloss} yet. They have never needed one.` : '');
  const ol = h('ol.core');
  steps.forEach((s, k) => {
    const next = steps[k + 1], gap = Math.max(0, s.t - (next ? Math.max(0, next.t) : 0));
    const star = s.root ? '*' : '';
    const more = h('div.more', { hidden: true });
    if (s.rule) more.append(h('p', null, h('code', null, s.rule)));
    if (s.real) more.append(h('p', null, s.real));
    if (s.old) more.append(h('p', null, 'It pushed out ', h('span.w', null, plain(s.old.w)), '.'));
    if (s.k === 'law' && s.e.v !== undefined) more.append(h('p', null, `This one began in ${placeName(W, s.e.v, s.e.t)} in ${yr(s.e.t)}. `, h('button.inline', { on: { click: () => openLaw(s.e, i) } }, 'See how far')));
    const flat = !more.childNodes.length;
    const why = flat ? h('span.why.flat', null, s.title) : h('button.why', { 'aria-expanded': 'false', on: { click: () => { const o = more.hidden; more.hidden = !o; why.setAttribute('aria-expanded', String(o)); } } }, s.title);
    const title = s.root ? h('span.why.flat', null, s.t === 0 ? 'The first language. The star means nobody ever wrote it down.' : s.title) : why;
    ol.append(h('li', { class: k === 0 ? 'now' : '', style: `min-height:${Math.round(58 + gap * 0.42)}px` },
      h('span.y', null, s.t < 0 ? 'before' : yr(s.t)), h('span.b', { style: `background:${s.t < 0 ? '#fff' : rgb(s.rgb)}` }),
      h('div.c', null, sayBtn(s.w, i, W, h('span.w', null, star + plain(s.w))), h('span.ipa', null, ipa(s.w)), title, more)));
  });
  return ol;
}

// ---- one word across the land
function openPicker() {
  stop();
  const groups = [['The world', 'water', 'ford'], ['Home', 'town', 'milk'], ['Animals', 'fish', 'butterfly'], ['People', 'mother', 'song'], ['The body', 'head', 'tear'], ['Numbers and qualities', 'one', 'bright'], ['Time', 'night', 'year'], ['Doing', 'eat', 'come']];
  openPanel('pick', h('div.head', null, h('p.big', null, 'Pick a word'), wideQ.matches ? null : closeBtn()), h('p.lede', null, 'See how every place on the map says it.'),
    groups.map(([t, a, b]) => [h('p.pick-h', null, t), h('div.pick', null, CONCEPTS.slice(CI[a], CI[b] + 1).map((q) => h('button', { 'aria-pressed': String(S.concept === q.i), on: { click: () => { setConcept(q.i); openWord(q.i); } } }, q.label)))]));
}
function openWord(c, keep) {
  const W = S.W, g = etyma(W, c, S.t), gl = CONCEPTS[c].label, top = keep ? inn.scrollTop : 0;
  S.place = -1; map.sel = -1; const real = g.filter((q) => q.k !== '-');
  const nf = new Set(real.flatMap((q) => [...q.forms.keys()])).size;
  openPanel('word', h('div.head', null, h('p.big', null, cap(gl)), closeBtn()),
    h('p.lede', null, real.length === 1 ? `One old word, now said ${nf === 1 ? 'the same way everywhere' : `${nf} different ways`}.` : `${real.length} unrelated words, said ${nf} different ways.`),
    g.map((q) => { if (q.k === '-') return h('div.ety', null, h('p', null, `${q.v.length} place${q.v.length > 1 ? 's have' : ' has'} no word for it. They have never seen one.`)); const f = [...q.forms.entries()].sort((a, b) => b[1].n - a[1].n), n0 = at(W.V[f[0][1].i], S.t).lex[c]; const o = originLine(W, n0);
      return h('div.ety', null, h('p', null, `${q.v.length} place${q.v.length > 1 ? 's' : ''}`, o ? ', ' + o : ''), h('div.forms', null, f.map(([k, x]) => h('button.w', { on: { click: () => { speak([x.w], voiceFor(W.seed, x.i)); } } }, k, h('span.n', null, String(x.n)))))); }),
    h('div.btns', null, h('button.btn', { on: { click: () => openPicker() } }, 'Another word')));
  if (keep) inn.scrollTop = top; else if (!wideQ.matches) requestAnimationFrame(() => { pads(); map.fit(true); });
  map.draw(); sync();
}

// ---- one sound change
function peak(W, e) { let m = 1; for (let t = e.t; t <= TICKS; t += 4) { let n = 0; for (const v of W.V) { const s = at(v, t); if (s && s.laws.includes(e)) n++; } if (n > m) m = n; } return m; }
function openLaw(e, from) {
  stop(); showLaw(e); const W = S.W, law = LAW[e.law], v = W.V[e.v]; S.place = -1; map.sel = -1;
  if (S.t < e.last) year(e.last);
  const en = v.tl.find((s) => s.e === e), prev = v.tl[v.tl.indexOf(en) - 1] || en, ex = [];
  for (const c of CONCEPTS) { const a = prev.lex[c.i], b = en.lex[c.i]; if (a && b && a !== b && b.e === e) ex.push([c, a, b]); }
  const pick = ex.slice(0, 40).filter((_, k) => k % Math.max(1, Math.floor(Math.min(40, ex.length) / 6)) === 0).slice(0, 6);
  const then = placeName(W, e.v, e.t), now = placeName(W, e.v, TICKS), most = peak(W, e);
  openPanel('law', h('div.head', null, h('p.big', null, law.name), closeBtn()),
    h('p.lede', null, `It began around ${yr(e.t)} in `, h('button.inline', { on: { click: () => openPlace(e.v) } }, then), now !== then ? `, the place now called ${now}` : '', `. ${most === 1 ? 'Nobody else took it up.' : `At its widest, ${most} places talked this way.`}${e.reach === 0 ? ' Nobody does any more.' : ''} It changed ${ex.length} of that village’s ${CONCEPTS.length} words.`),
    h('div.btns', null, h('button.btn.mag', { on: { click: () => play(Math.max(0, e.t - 2), Math.min(TICKS, e.last + 3), 5200) } }, 'Watch it spread'), from !== undefined ? h('button.btn', { on: { click: () => { S.law = map.law = null; layer(); openPlace(from); } } }, `Back to ${placeName(W, from, S.t)}`) : null),
    h('h2', null, 'In that village'),
    h('ul', null, pick.map(([c, a, b]) => h('li.row', null, h('span', null, c.gloss), sayBtn(a.w, e.v, W, h('span.w', { style: 'font-weight:400' }, plain(a.w))), h('span.n', null, '→'), sayBtn(b.w, e.v, W)))),
    h('h2', null, 'It has really happened'), h('p.lede', { style: 'margin-top:0' }, law.real), h('p.sub', null, law.rule));
  if (!wideQ.matches) requestAnimationFrame(() => { pads(); map.fit(true); });
  map.draw(); sync();
}

// ---------------------------------------------------------------- walking
// For most of history you could cross a continent on foot and never meet a language border,
// only neighbours who talked a little differently from the last ones.
function paths(a) {
  const nb = S.W.land.nb, D = nb.map(() => 1e9), P = nb.map(() => -1), open = new Set([a]); D[a] = 0;
  while (open.size) { let u = -1; for (const q of open) if (u < 0 || D[q] < D[u]) u = q; open.delete(u); for (const e of nb[u]) { if (!at(S.W.V[e.to], S.t)) continue; const d = D[u] + e.e.w * (e.sea ? 3 : 1) + 4; if (d < D[e.to]) { D[e.to] = d; P[e.to] = u; open.add(e.to); } } }
  return { D, P };
}
function route2(a, b) { const { P } = paths(a), r = [b]; while (r[0] !== a && P[r[0]] >= 0) r.unshift(P[r[0]]); return r; }
function longWalk() {
  // try a road between each pair of far corners, and keep the one where the most happens
  const L = S.W.land, alive = L.sites.filter((q) => at(S.W.V[q.i], S.t) && L.nb[q.i].some((e) => !e.sea)), ends = new Set();
  for (const f of [(q) => q.x, (q) => q.y, (q) => q.x + q.y, (q) => q.x - q.y]) { const o = alive.slice().sort((a, b) => f(a) - f(b)); ends.add(o[0].i); ends.add(o[o.length - 1].i); }
  let best = null, bs = -1; const E = [...ends];
  for (const a of E) { const { P } = paths(a); for (const b of E) { if (b <= a) continue; const r = [b]; while (r[0] !== a && P[r[0]] >= 0) r.unshift(P[r[0]]); if (r[0] !== a) continue; const st = r.map((i) => at(S.W.V[i], S.t)), c = walkWord(r), f = st.map((q) => (q.lex[c] ? plain(q.lex[c].w) : '')); let ch = 0; for (let k = 1; k < f.length; k++) if (f[k] !== f[k - 1]) ch++; const sc = ch * 1.4 + Math.min(r.length, 20) - Math.max(0, r.length - 22) * 1.5; if (sc > bs) { bs = sc; best = r; } } }
  return best || [S.W.home, L.nb[S.W.home][0].to];
}
function endWalk() { if (!S.walk) return; clearTimeout(S.walk.timer); S.walk = null; map.road = null; map.draw(); }
function openWalk(r, c) {
  stop(); endWalk(); const W = S.W, w = { r, c: c ?? S.concept ?? walkWord(r), k: -1, timer: 0, on: false }; S.walk = w; S.place = -1; map.sel = -1; S.law = map.law = null; map.mode = 'langs';
  const st = r.map((i) => at(W.V[i], S.t)), gl = CONCEPTS[w.c].gloss, same = (a, b) => lexDist(a.lex, b.lex);
  const breaks = r.slice(1).filter((_, k) => same(st[k], st[k + 1]) > 0.36).length, ends = same(st[0], st[st.length - 1]);
  const go = h('button.btn.mag', { on: { click: () => (w.on ? pause() : start()) } }), li = [];
  const rows = h('ol.walk', null, r.map((i, k) => {
    const n = st[k].lex[w.c], prev = k ? st[k - 1].lex[w.c] : null, la = langOf(W, i, S.t), lb = k ? langOf(W, r[k - 1], S.t) : null, d = k ? same(st[k - 1], st[k]) : 0;
    const row = h('li', null, h('button', { on: { click: () => { pause(); step(k); } } }, h('i.sw', { style: `background:${rgb(st[k].rgb)}` }), h('span.w', { class: prev && n && plain(prev.w) === plain(n.w) ? 'dim' : '' }, n ? plain(n.w) : 'no word'), h('small', null, placeName(W, i, S.t))));
    li.push(row);
    return [k && la !== lb ? h('li.edge', { class: d > 0.36 ? 'hard' : '' }, d > 0.36 ? `${lb.name} ends, ${la.name} begins. Hard to follow from here.` : `${lb.name} shades into ${la.name}. They still understand each other.`) : null, row];
  }));
  const label = () => { go.replaceChildren(w.on ? 'Stop' : w.k < 0 || w.k >= r.length - 1 ? 'Start walking' : 'Keep walking'); };
  function step(k) {
    w.k = k; const i = r[k], n = st[k].lex[w.c]; map.road = { r, k, word: n ? plain(n.w) : '' }; map.draw();
    li.forEach((q, j) => q.classList.toggle('here', j === k));
    const q = li[k], top = q.offsetTop - inn.clientHeight * 0.45; if (q.offsetTop < inn.scrollTop + 40 || q.offsetTop > inn.scrollTop + inn.clientHeight - 70) inn.scrollTo({ top, behavior: still.matches ? 'auto' : 'smooth' });
    return n ? speak([n.w], voiceFor(W.seed, i)) : 0.4;
  }
  function start() { w.on = true; label(); const next = () => { if (S.walk !== w || !w.on) return; const k = w.k >= r.length - 1 ? 0 : w.k + 1, d = step(k); if (k === r.length - 1) { w.on = false; label(); return; } w.timer = setTimeout(next, Math.max(0.75, d + 0.22) * 1000); }; next(); }
  function pause() { w.on = false; clearTimeout(w.timer); label(); }
  label();
  openPanel('walk', h('div.head', null, h('p.big', null, `${placeName(W, r[0], S.t)} to ${placeName(W, r[r.length - 1], S.t)}`), closeBtn()),
    h('p.lede', null, `${r.length} villages, each saying “${gl}”. `, ends < 0.36 ? 'People at the two ends still understand each other.' : breaks === 0 ? 'Every village on this road understands the next one. The people at its two ends could not understand each other at all.' : `The people at the two ends could not understand each other. Along the way there ${breaks === 1 ? 'is only one place' : `are only ${breaks} places`} where one village can’t follow the next.`),
    h('div.btns', null, go, h('button.btn', { on: { click: () => { const o = goodWords(r); openWalk(r, o[(o.indexOf(w.c) + 1) % o.length]); } } }, 'Another word')), rows);
  map.road = { r, k: -1 }; layer();
  requestAnimationFrame(() => { pads(); frame(r); }); map.draw(); sync();
}
function frame(r) { const s = r.map((i) => S.W.land.sites[i]), p = map.pad, x0 = Math.min(...s.map((q) => q.x)), x1 = Math.max(...s.map((q) => q.x)), y0 = Math.min(...s.map((q) => q.y)), y1 = Math.max(...s.map((q) => q.y)); const aw = map.w - p.l - p.r - 90, ah = map.h - p.t - p.b - 60, k = Math.max(map.k0 * 0.9, Math.min(map.k0 * 3, aw / (x1 - x0 + 1), ah / (y1 - y0 + 1))); map.go(k, p.l + 45 + (aw - k * (x1 - x0)) / 2 - k * x0, p.t + 35 + (ah - k * (y1 - y0)) / 2 - k * y0, true); }
// words that keep changing along the road, best first
function goodWords(r) { const st = r.map((i) => at(S.W.V[i], S.t)); return CONCEPTS.map((q) => { const f = st.map((s) => (s.lex[q.i] ? plain(s.lex[q.i].w) : '')); let ch = 0; for (let k = 1; k < f.length; k++) if (f[k] !== f[k - 1]) ch++; const et = new Set(st.map((s) => (s.lex[q.i] ? s.lex[q.i].ety : '-'))).size; return [ch + new Set(f).size * 0.6 - Math.max(0, et - 2) * 1.6 - (f.includes('') ? 9 : 0), q.i]; }).sort((a, b) => b[0] - a[0]).slice(0, 14).map((q) => q[1]); }
const walkWord = (r) => goodWords(r)[0];

// ---------------------------------------------------------------- addresses
function sync() {
  if (body.dataset.view !== 'map' || !S.W) return;
  let a = '#/' + S.seed;
  if (S.walk) a += `/walk/${S.walk.r[0]}-${S.walk.r[S.walk.r.length - 1]}`; else if (S.place >= 0) a += '/place/' + S.place; else if (S.concept !== null) a += '/word/' + CONCEPTS[S.concept].id; else if (S.law) a += '/change/' + S.law.id;
  if (S.t < TICKS) a += '/year/' + Math.round(S.t) * STEP;
  if (location.hash !== a) history.replaceState(null, '', a);
}
function route() {
  const p = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  const view = p[0] === 'puzzle' || p[0] === 'about' ? p[0] : 'map';
  body.dataset.view = view; stop(); hush(); endWalk();
  $('map').hidden = view !== 'map'; $('puzzle').hidden = view !== 'puzzle'; $('about').hidden = view !== 'about';
  for (const a of document.querySelectorAll('nav a')) if (a.dataset.nav === view) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  document.title = { map: 'Unattested', puzzle: 'Puzzle · Unattested', about: 'About · Unattested' }[view];
  if (view === 'puzzle') { showPuzzle($('puzzle'), p.slice(1), grow); return; }
  if (view === 'about') { showAbout($('about')); return; }
  const seed = Math.max(1, Math.min(9999999, parseInt(p[0], 10) || S.seed || HOME_SHEET));
  const opt = {}; for (let k = 1; k + 1 < p.length; k += 2) opt[p[k]] = p[k + 1];
  const apply = (W, fresh) => {
    if (opt.year) year(Math.max(0, Math.min(TICKS, Math.round(+opt.year / STEP) || 0)));
    const wk = opt.walk && opt.walk.split('-').map(Number);
    if (wk && W.V[wk[0]] && W.V[wk[1]]) openWalk(route2(wk[0], wk[1]));
    else if (opt.place !== undefined && W.V[+opt.place]) openPlace(+opt.place);
    else if (opt.word && CI[opt.word] !== undefined) { setConcept(CI[opt.word]); openWord(CI[opt.word]); }
    else if (opt.change && W.events[+opt.change] && W.events[+opt.change].type === 'law') openLaw(W.events[+opt.change]);
    else {
      if (wideQ.matches) openLand();
      if (fresh && !opt.year) { if (still.matches) year(TICKS); else { play(0, TICKS, 11000, () => { hint('Tap any place to hear it', 5000); if (wideQ.matches) openLand(true); }); S.auto = true; } }
    }
  };
  if (S.seed === seed && S.W) { map.resize(); if (p.length > 1) apply(S.W, false); else { map.draw(); if (wideQ.matches && !S.panel) openLand(); } }
  else openSheet(seed, (W) => apply(W, true));
}
window.addEventListener('hashchange', route);
wideQ.addEventListener('change', () => { layer(); pads(); if (S.W && wideQ.matches && !S.panel) openLand(); });
window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && body.dataset.view === 'map' && S.panel) closePanel(); });
window.__u = { openWalk, longWalk, route2, S, map, year, openPlace, openLand, openWord, setConcept, openLaw };
(document.fonts ? Promise.race([Promise.all(['600 12px "Fira Sans Condensed"', '500 12px "Fira Sans Condensed"', 'italic 600 12px "Brygada 1918"'].map((f) => document.fonts.load(f, 'aāʃɸ'))), new Promise((r) => setTimeout(r, 1500))]).catch(() => 0) : Promise.resolve()).then(() => { pads(); route(); map.draw(); document.fonts && document.fonts.ready.then(() => map.draw()); });
