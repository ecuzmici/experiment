import { h, $ } from './dom.js';
import { hash } from './rng.js';
import { Notebook, answerTime, answerPerson, answerThing, answerCaught, next, pianoAt } from './night.js';
import { say, ask, opening, motive, THING, SECRET, nameOf, cap, looked, pro, was } from './talk.js';
import { WHO } from './cast.js';
import { SLOTS, clock, clockShort, ROOMS, way } from './house.js';
import { FOUND } from './cases.js';
import { house, spot, figure, PROP, PLACE, hidingPlace, BOX, bedBox } from './scene.js';
import { COAT, dollSvg } from './people.js';
import { icon } from './icons.js';
import { snow } from './snow.js';
import { sound, chime, tune, click, soundOn } from './sound.js';
import { about } from './about.js';
import { nightFor, tonight, dayName, plan, questions, OTHER } from './calendar.js';

const T = SLOTS, INK = { ...COAT, bruno: '#b07a45' }, main = $('main'), sheet = $('sheet'), still = matchMedia('(prefers-reduced-motion: reduce)');
let G = null; // the game on the table

// ---------------------------------------------------------------- opening a case
const KEY = 'night-before';
const store = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
const put = (f) => { try { const s = store(); f(s); localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* private window */ } };
function open(id) {
  const N = nightFor(id); if (!N) { main.replaceChildren(h('p.boot', null, 'That night won’t come clear. Try another.')); return; }
  G = { id, N, B: new Notebook(N), t: 0, who: null, last: null, struck: new Set(), done: null, told: opening(N) };
  const s = store()[id]; if (s) { for (const q of s.asked || []) { const a = answer(q); if (a) G.B.add(a); } G.struck = new Set((s.struck || []).filter((p) => N.cast.includes(p))); G.hints = s.hints || 0; G.done = s.done || null; }
  for (const a of G.B.log) if (a.t !== undefined) G.t = a.t; // pick up where they left off
  if (G.done) reveal(true); else { play(); if (!G.B.log.length) intro(); }
}
const save = () => put((s) => { s[G.id] = { asked: G.B.log.map((a) => Notebook.id(a)), struck: [...G.struck], hints: G.hints || 0, done: G.done, at: Date.now() }; const ks = Object.keys(s).filter((k) => s[k].at).sort((a, b) => s[b].at - s[a].at); for (const k of ks.slice(80)) delete s[k]; });
function answer(id) { const [k, p, x] = id.split(':'), N = G.N; if (!N.cast.includes(p)) return null; return k === 't' ? answerTime(N, p, +x) : k === 'p' ? answerPerson(N, p, x) : k === 'x' ? answerThing(N, p) : k === 'c' ? answerCaught(N, p, +x) : null; }
const find = (id) => G.B.log.find((a) => Notebook.id(a) === id);
const spent = () => G.B.log.length + (G.hints || 0), limit = () => questions(G.id), left = () => limit() - spent();
const morning = (n) => { const m = 480 + n * 5; return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };

// ---------------------------------------------------------------- the table: house, notebook, clock
let ui = null;
function play() {
  const N = G.N, stage = h('div.stage'), board = h('div'), foot = h('div.foot'), legend = h('div.legend');
  stage.innerHTML = house(N) + '<canvas class="snowfall"></canvas>';
  const cap_ = h('div.sky'); stage.append(cap_);
  main.replaceChildren(h('div.play', null, stage, h('div.under', null, board, legend, h('div.btns', null, h('button.btn.line', { on: { click: think } }, 'Help me think (costs a question)')))), foot);
  ui = { stage, board, foot, legend, cap: cap_, dolls: dolls(stage) }; snow(stage.querySelector('.snowfall'));
  for (const q of stage.querySelectorAll('.hit')) q.addEventListener('click', () => tapRoom(q.dataset.hit));
  paint();
}
const key = (cls, txt) => h('span', null, h('i.cell', { class: cls, style: '--c:#5d8a72', html: icon('library') }), txt);
function dolls(stage) { const g = stage.querySelector('.dolls'), out = {}; for (const p of G.N.cast) { const e = document.createElementNS('http://www.w3.org/2000/svg', 'g'); e.setAttribute('class', 'doll'); e.innerHTML = figure(p); e.style.transition = 'none'; requestAnimationFrame(() => requestAnimationFrame(() => { e.style.transition = ''; })); g.append(e); out[p] = e; } return out; }
const at = (e, x, y, s) => { e.style.transform = `translate(${x}px, ${y}px) scale(${s})`; };

// what the notebook says about one half hour
function belief(t) {
  const S = G.B.sure(), out = {};
  for (const p of G.N.cast) { const c = G.B.cells[p][t], said = c.claims.length ? c.claims[c.claims.length - 1].room : null, told = c.told.length ? c.told[0].room : null, clash = G.B.clash(p, t); out[p] = { sure: S[p][t], said, told, clash, room: S[p][t] || said }; }
  return out;
}
function paint() {
  const N = G.N, b = belief(G.t), rooms = {};
  for (const p of N.cast) if (b[p].room) { const k = b[p].room === 'bed' ? 'bed:' + p : b[p].room; (rooms[k] = rooms[k] || []).push(p); }
  const out = N.cast.filter((p) => !b[p].room);
  for (const p of N.cast) {
    const e = ui.dolls[p]; let pos;
    if (b[p].room) { const k = b[p].room === 'bed' ? 'bed:' + p : b[p].room, l = rooms[k]; pos = spot(N, b[p].room, p, l.indexOf(p), l.length); e.setAttribute('class', 'doll' + (b[p].sure ? '' : ' said')); }
    else { const i = out.indexOf(p), m = out.length; pos = [172 + (208 / N.cast.length) * (i + 0.5 + (N.cast.length - m) / 2), 319 + (i % 2) * 6, 0.62]; e.setAttribute('class', 'doll out'); }
    at(e, ...pos);
  }
  lights(ui.stage, (k) => !!rooms[k]);
  // the thing itself: there, gone, or who knows
  const [a, z] = G.B.window(), pr = ui.stage.querySelector('.prop'), th = N.thing; pr.innerHTML = G.t >= a && G.t > z ? '' : `<g transform="translate(${PLACE[th]})" opacity="${G.t < a ? 1 : 0.55}">${PROP[th]()}</g>`;
  ui.cap.replaceChildren(h('b', null, cap(clock(G.t))), out.length === N.cast.length ? 'Nobody placed yet' : out.length ? `${out.length} not placed yet` : 'Everybody is somewhere');
  board(b); foot();
  if (!G.B.log.length) ui.legend.replaceChildren(h('p', null, 'Tap a square to ask somebody where they were at that time. Tap a time to see it in the house.'));
  else if (ui.legend.childNodes.length < 2) ui.legend.replaceChildren(key('said', 'what they say'), key('seen', 'somebody saw them there'), key('told', 'only hearsay'), key('said clash', 'doesn’t fit'));
}
function lights(stage, on) { for (const d of stage.querySelectorAll('.dark')) d.classList.toggle('lit', !!on(d.dataset.dark)); for (const d of stage.querySelectorAll('.glow')) d.classList.toggle('lit', !!on(d.dataset.glow)); }

function board() {
  const N = G.N, B = G.B, S = B.sure(), th = THING[N.thing], [a, z] = B.window();
  const thing = (t) => { const o = B.obs.filter((x) => x.t === t).map((x) => x.state)[0]; if (o === 'here' || t < a) return h('span.cell', { title: 'It was there', html: `<svg viewBox="-9 -9 18 18">${PROP[N.thing]()}</svg>` }); if (o === 'gone' || t > z) return h('span.cell.gone', { title: 'It was gone', html: `<svg viewBox="-9 -9 18 18">${PROP[N.thing]()}</svg>` }); return h('span.cell.maybe', { title: 'Nobody has said' }, '?'); };
  const tb = h('table.board', null, h('thead', null, h('tr', null, h('th.who'), Array.from({ length: T }, (_, t) => h('th', null, h('button.tm', { 'aria-pressed': String(t === G.t), on: { click: () => { G.t = t; click(); paint(); } }, 'aria-label': clock(t) }, clockShort(t)))))),
    h('tbody', null, h('tr.thing', null, h('th.who', { scope: 'row' }, h('button.nm', { on: { click: () => thingSheet() } }, h('span', null, cap(th.name)))), Array.from({ length: T }, (_, t) => h('td', null, thing(t)))),
      N.cast.map((p) => h('tr', { style: `--c:${INK[p]}` }, h('th.who', { scope: 'row' }, h('button.nm', { class: G.struck.has(p) ? 'struck' : '', on: { click: () => talk(p) }, 'aria-label': `Talk to ${WHO[p].name}` }, h('i.face', { html: dollSvg(p, 28, true) }), h('span', null, WHO[p].short))),
        Array.from({ length: T }, (_, t) => { const c = B.cells[p][t], said = c.claims.length ? c.claims[c.claims.length - 1].room : null, sure = S[p][t], told = c.told.length ? c.told[0].room : null, clash = B.clash(p, t); const room = sure || said || told, cls = (sure ? 'seen' : said ? 'said' : told ? 'told' : 'none') + (clash ? ' clash' : '') + (G.who === p && G.t === t ? ' on' : '');
          return h('td', null, h('button.cell', { class: cls, html: room ? icon(room) : '', 'aria-label': `${WHO[p].short}, ${clock(t)}: ${sure ? 'seen ' + ROOMS[sure].in.replace('{his}', 'their') : said ? 'says ' + ROOMS[said].in.replace('{his}', 'their') : told ? 'hearsay' : 'not asked'}${clash ? ', doesn’t fit' : ''}`, on: { click: () => { G.t = t; talk(p, t); } } })); })))));
  ui.board.replaceChildren(tb);
}
function foot() {
  const n = left();
  ui.foot.replaceChildren(h('p', null, h('b', null, morning(spent())), n > 0 ? `${n} question${n === 1 ? '' : 's'} left` : 'The plough is here'), h('button.btn.lamp', { on: { click: accuse } }, 'I know who it was'));
}
function tapRoom(k) { const b = belief(G.t), l = G.N.cast.filter((p) => b[p].room && (b[p].room === 'bed' ? 'bed:' + p : b[p].room) === k); if (l.length === 1) talk(l[0], G.t); else if (k.startsWith('bed:')) talk(k.slice(4), G.t); }

// ---------------------------------------------------------------- sheets
function show(tall, ...kids) { sheet.className = 'sheet' + (tall ? ' tall' : ''); sheet.hidden = false; sheet.replaceChildren(h('button.x', { 'aria-label': 'Close', on: { click: hide } }, '×'), ...kids.flat(9).filter(Boolean)); sheet.scrollTop = 0; sheet.style.animation = 'none'; void sheet.offsetWidth; if (!G || G.sheet !== 'open') sheet.style.animation = ''; if (G) G.sheet = 'open'; sheet.focus({ preventScroll: true }); }
function hide() { sheet.hidden = true; if (G) { G.sheet = null; G.locked = false; G.who = null; G.last = null; if (ui && !G.done && main.contains(ui.stage)) paint(); } }
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !sheet.hidden) hide(); });
document.addEventListener('pointerdown', (e) => { if (!sheet.hidden && G && !G.locked && !sheet.contains(e.target) && !e.target.closest('button, .hit')) hide(); });

const traits = (p) => WHO[p].traits.map((t) => ({ piano: 'Plays the piano.', pipe: 'Smokes a pipe.', lavender: 'Wears lavender.', stick: 'Walks with a stick.' })[t]).join(' ');
function put_(id) { // put a question
  if (find(id)) return find(id); if (left() <= 0) { accuse(true); return null; }
  const was_ = spent(), a = answer(id); G.B.add(a); save(); if (Math.floor(spent() / 6) > Math.floor(was_ / 6)) chime(Math.floor(spent() / 6)); else click(); return a;
}
function talk(p, t, id) {
  const N = G.N, B = G.B, c = WHO[p]; G.who = p; if (t !== undefined) G.t = t; else t = G.t;
  const tid = `t:${p}:${t}`; id = id || (find(`c:${p}:${t}`) ? `c:${p}:${t}` : tid); const a = find(id), fresh = G.fresh === id; G.fresh = null;
  const go = (q) => { const known = !!find(q), r = put_(q); if (!r) return; G.fresh = known ? null : q; if (r.kind !== 'person' && r.kind !== 'thing') G.t = r.t; talk(p, G.t, q); };
  const clash = B.cells[p][t].caught && B.cells[p][t].stands ? null : B.clash(p, t);
  paint();
  const met = B.log.some((q) => q.p === p); const parts = [h('div.person', null, h('div.pic', { html: dollSvg(p, 58) }), h('div', null, h('h2', null, c.name), met ? null : h('p', null, c.about), traits(p) ? h('p', null, h('b', null, traits(p))) : met ? h('p', null, c.about) : null))];
  if (a) { if (a.kind === 'caught' && find(tid)) parts.push(h('p.q', null, ask(N, find(tid))), h('p.a', { style: 'opacity:.55;font-size:17px' }, say(N, find(tid)))); parts.push(h('p.q', null, a.kind === 'caught' ? 'That can’t be right.' : ask(N, a)), h('p.a', { class: fresh ? 'new' : '', role: 'status' }, say(N, a))); }
  else if (left() > 0) parts.push(h('div.btns', null, h('button.btn', { on: { click: () => go(tid) } }, `Ask: where were you at ${clock(t)}?`)));
  else parts.push(h('p.a', null, 'There’s no time left to ask anything new. The plough is at the door.'));
  if (a && a.kind !== 'person' && a.kind !== 'thing' && clash) parts.push(h('div.but', null, h('p', null, doubt(p, t, clash)), h('div.btns', null, B.cells[p][t].caught ? h('p', null, 'You have already put that to {him}.'.replace('{him}', c.she ? 'her' : 'him')) : h('button.btn.red', { on: { click: () => go(`c:${p}:${t}`) } }, 'That can’t be right'))));
  parts.push(h('div.more', null, h('h3', null, 'Where were you at…'), h('div.times', null, Array.from({ length: T }, (_, u) => { const q = find(`t:${p}:${u}`); return h('button', { class: (q ? 'done' : '') + (u === t && a && a.kind !== 'person' && a.kind !== 'thing' ? ' cur' : ''), on: { click: () => { G.t = u; go(find(`c:${p}:${u}`) ? `c:${p}:${u}` : `t:${p}:${u}`); } }, 'aria-label': clock(u) }, clockShort(u)); })),
    h('h3', null, 'When did you see…'), h('div.faces', null, N.cast.filter((q) => q !== p).map((q) => h('button', { class: find(`p:${p}:${q}`) ? 'done' : '', on: { click: () => go(`p:${p}:${q}`) } }, h('i', { html: dollSvg(q, 36, true) }), WHO[q].short)), h('button', { class: find(`x:${p}`) ? 'done' : '', on: { click: () => go(`x:${p}`) } }, h('i', { html: `<svg viewBox="-8 -10 16 20" width="36">${PROP[N.thing]()}</svg>` }), cap(THING[N.thing].name)))),
    h('div.btns', null, h('button.btn.line', { on: { click: () => { if (G.struck.has(p)) G.struck.delete(p); else G.struck.add(p); save(); talk(p, t, id); } } }, G.struck.has(p) ? 'Put back on the list' : `Cross ${c.she ? 'her' : 'him'} off`)));
  show(false, parts);
}
function doubt(p, t, x) {
  const c = WHO[p], he = c.she ? 'she' : 'he', in_ = pro(ROOMS[x.room].in, p);
  if (x.how === 'seen') return `But ${nameOf(x.by)} saw ${c.she ? 'her' : 'him'} ${in_} then.`;
  if (x.how === 'must') return `But somebody was ${in_} then, and from what you know it can only have been ${nameOf(p)}.`;
  return `But ${nameOf(x.by)} was ${in_} then too, by ${WHO[x.by].she ? 'her' : 'his'} own account, and says nothing about ${nameOf(p)}. One of them is wrong.`;
}
function thingSheet() {
  const N = G.N, th = THING[N.thing], [a, z] = G.B.window(), o = G.told;
  show(false, h('div.prose', null, h('h2', { style: 'margin-top:0' }, o.title), h('p', null, `${cap(th.the)} was ${th.where} at eight. It turned up ${FOUND[N.X]}.`),
    h('p', null, a === z ? `From what you’ve heard, it went at ${clock(a)}.` : a === 1 && z === T - 2 ? 'Nobody has told you anything about it since dinner. Anyone who was in the room, or walked through it, will have noticed.' : `From what you’ve heard, it went somewhere between ${clock(a)} and ${clock(z)}.`),
    h('p', null, `So one of them was alone ${ROOMS[N.R].in} at some point then, and was ${ROOMS[N.X].in} half an hour later.`)));
}

// ---------------------------------------------------------------- words of advice
const RULES = [
  'Everyone was somewhere. The clock strikes every half hour, and nobody was in two places between one strike and the next.',
  'One person took it, alone in the room, and half an hour later they were at the hiding place. They will lie about where they were both times.',
  'Others may be lying too, to keep a secret of their own. They only ever lie about where they themselves were.',
  'What somebody saw is true. Nobody here lies about another person. They may leave something out.',
  'What somebody was told is only what they were told.',
  'Put a contradiction to someone who is lying and they will change their story. The new one may be true. It may not.'];
function intro() {
  const o = G.told; G.locked = true;
  show(true, h('div.prose', null, h('p.small', null, G.id === 'small' ? 'A small one, to learn on' : G.id[0] === 'r' ? 'Some other night' : `Night ${G.id}${plan(+G.id).mood ? ', ' + plan(+G.id).mood : ''}`), h('h1', null, o.title), o.lines.map((l) => h('p', null, l)),
    h('p', null, `You came up behind the plough’s first run, and it will be back at ${{ 18: 'half past nine', 30: 'half past ten', 36: 'eleven' }[limit()]}. That gives you time for ${{ 18: 'eighteen', 30: 'thirty', 36: 'thirty-six' }[limit()]} questions.`),
    h('div.btns', null, h('button.btn', { on: { click: () => { G.locked = false; hide(); save(); if (!store().seen) { put((s) => { s.seen = 1; }); rules(); } } } }, 'Go in')), store().seen || G.id === 'small' ? null : h('p.small', { style: 'margin-top:18px' }, 'First time? ', h('a', { href: '#/small' }, 'Start with a small one'), ', four people and one secret.')));
}
function rules() {
  show(true, h('div.prose', null, h('h1', null, 'What you can count on'), h('ol', null, RULES.map((r) => h('li', null, r))),
    h('h2', null, 'How to ask'), h('p', null, 'Tap a square in the notebook to ask somebody about that half hour, or a name to ask about somebody else. Each question takes five minutes. The house shows what you believe so far: people stand where they were seen, and are faint where you have only their word.'),
    h('p', null, 'You are looking for the one person who could have been alone with the thing when it went, and at the hiding place half an hour later. Catching someone in a lie isn’t the same as catching the thief. It is often how you find out they’re innocent.'),
    h('p', null, 'If you’re stuck, there’s a button under the notebook that thinks it through with you. That takes five minutes too.')));
}
function think() {
  if (left() <= 0) return accuse(true);
  G.hints = (G.hints || 0) + 1; const N = G.N, B = G.B, S = B.sure(), sus = B.suspects(), [a, z] = B.window(), clear = N.cast.filter((p) => !sus.includes(p) && !G.struck.has(p)); let txt;
  if (sus.length === 1) txt = 'From what you’ve been told, only one of them could have done it. You have everything you need.';
  else if (clear.length) { const p = clear[0], c = WHO[p], ks = []; for (let k = a; k <= Math.min(z, T - 2); k++) ks.push(k); const all = ks.every((k) => S[p][k]);
    txt = `You can cross off ${nameOf(p)}. ` + (all ? `It went ${a === z ? `at ${clock(a)}` : `between ${clock(a)} and ${clock(z)}`}, and somebody can place ${c.she ? 'her' : 'him'} for all of that.` : `There’s no half hour when ${c.she ? 'she' : 'he'} could have taken it and then been ${ROOMS[N.X].in} by the next.`); }
  else { const n = next(N, B.log).a, p = n.p, him = WHO[p].she ? 'her' : 'him', wide = a === 1 && z === T - 2;
    if (n.kind === 'caught') txt = `What ${nameOf(p)} says about ${clock(n.t)} doesn’t fit with what you’ve heard. Put it to ${him}.`;
    else if (n.kind === 'thing') txt = `${wide ? 'You don’t yet know when it went' : 'You could narrow down when it went'}. I’d ask ${nameOf(p)} about ${THING[N.thing].the}.`;
    else if (n.kind === 'time') txt = `${wide ? 'You don’t yet know when it went, or who was where. ' : ''}I’d ask ${nameOf(p)} about ${clock(n.t)}. ${WHO[p].she ? 'She' : 'He'} may have seen something.`;
    else { const q = n.q, gap = [...Array(T).keys()].find((t) => t >= a && t <= z + 1 && !S[q][t] && n.sights.some((x) => x.t === t)); txt = gap === undefined ? `I’d ask ${nameOf(p)} about ${nameOf(q)}.` : `Nobody has placed ${nameOf(q)} at ${clock(gap)}. I’d ask ${nameOf(p)} about ${WHO[q].she ? 'her' : 'him'}.`; } }
  save(); show(false, h('div.prose', null, h('h2', { style: 'margin-top:0' }, 'Thinking it through'), h('p', null, txt), h('div.btns', null, clear.length && sus.length > 1 ? h('button.btn', { on: { click: () => { G.struck.add(clear[0]); save(); hide(); } } }, 'Cross off') : h('button.btn', { on: { click: hide } }, 'Right')))); paint();
}

// ---------------------------------------------------------------- naming someone
function accuse(forced) {
  forced = forced === true; let pick = null; const N = G.N, go = h('button.btn.red', { disabled: true, on: { click: () => { if (!pick) return; G.done = { who: pick, n: spent(), ok: pick === N.thief }; save(); hide(); reveal(false); } } }, 'Choose someone');
  const grid = h('div.pickt', null, N.cast.map((p) => h('button', { 'aria-pressed': 'false', class: G.struck.has(p) ? 'struck' : '', on: { click: (e) => { pick = p; for (const b of grid.children) b.setAttribute('aria-pressed', String(b === e.currentTarget)); go.disabled = false; go.textContent = `It was ${nameOf(p)}`; } } }, h('i', { html: dollSvg(p, 62) }), WHO[p].short)));
  show(true, h('div.prose', null, h('h1', null, forced ? 'The plough is at the door' : 'Who was it?'), h('p', null, forced ? 'No more questions. You can still close this and look through your notes, but then you have to say.' : 'You only get to say it once. After that the lights come on.')), grid, h('div.btns', null, go));
}

// ---------------------------------------------------------------- what really happened
function reveal(again) {
  const N = G.N, right = G.done.who === N.thief, stage = h('div.stage'), th = THING[N.thing];
  stage.innerHTML = house(N, 'r') + '<canvas class="snowfall"></canvas>'; const sky = h('div.sky'); stage.append(sky);
  const now = h('div.now', { 'aria-live': 'polite' }), scrub = h('div.scrub', null, Array.from({ length: T }, (_, t) => h('button', { on: { click: () => { stop(); step(t); } }, 'aria-label': clock(t) }, clockShort(t)))), rest = h('div'), ctl = h('div.btns');
  main.replaceChildren(h('div.play', null, stage, h('div.under', null, h('div.truth', null, now, scrub, ctl, rest)))); scrollTo(0, 0);
  const D = dolls(stage); snow(stage.querySelector('.snowfall')); let cur = -1, timer = 0, far = again ? T : -1;
  const posOf = (t) => { const R = {}; for (const p of N.cast) { const k = N.loc[p][t] === 'bed' ? 'bed:' + p : N.loc[p][t]; (R[k] = R[k] || []).push(p); } const o = {}; for (const k in R) R[k].forEach((p, i) => { o[p] = spot(N, k.startsWith('bed') ? 'bed' : k, p, i, R[k].length); }); return [o, R]; };
  function step(t, walk) {
    const [pos, R] = posOf(t), was_ = cur >= 0 ? posOf(cur)[0] : null; const from = cur; cur = t; far = Math.max(far, t);
    lights(stage, (k) => !!R[k]);
    for (const p of N.cast) { const e = D[p], [x, y, s] = pos[p];
      if (walk && was_ && !still.matches && e.animate) { const pts = [was_[p], ...route(N, p, N.loc[p][from], N.loc[p][t]), pos[p]]; let L = 0; const ds = pts.map((q, i) => (i ? (L += Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1])) : 0)); e.style.transition = 'none'; at(e, x, y, s); if (L > 1) e.animate(pts.map((q, i) => ({ transform: `translate(${q[0]}px, ${q[1]}px) scale(${q[2] || s})`, offset: ds[i] / L })), { duration: Math.min(2800, 700 + L * 9), easing: 'ease-in-out' }); }
      else { e.style.transition = ''; at(e, x, y, s); } }
    const pr = stage.querySelector('.prop'), k = N.k, hh = N.h, [px, py] = PLACE[N.thing], [hx, hy] = hidingPlace(N.X), tp = pos[N.thief];
    pr.innerHTML = t < k ? `<g transform="translate(${px} ${py})">${PROP[N.thing]()}</g>` : t < hh ? `<g transform="translate(${tp[0] + 9} ${tp[1] - 12}) scale(.8)">${PROP[N.thing]()}</g>` : `<g transform="translate(${hx} ${hy}) scale(.8)">${PROP[N.thing]()}</g>`;
    if (t >= k && t < hh) D[N.thief].parentNode.append(D[N.thief]);
    sky.replaceChildren(h('b', null, cap(clock(t))));
    now.className = 'now' + (t === k || t === hh ? ' hot' : ''); now.replaceChildren(...caption(N, t)); [...scrub.children].forEach((b, i) => { b.classList.toggle('cur', i === t); b.classList.toggle('hot', i <= far && (i === N.k || i === N.h)); });
    if (walk) { if (pianoAt(N, t)) tune(hash(N.seed, t)); else chime(t); }
  }
  const stop = () => { clearTimeout(timer); timer = 0; button(); };
  const button = () => ctl.replaceChildren(h('button.btn', { on: { click: () => (timer ? stop() : watch(cur >= T - 1 ? 0 : cur + 1)) } }, timer ? 'Stop' : cur < 0 ? 'Watch the evening' : 'Watch it again'));
  function watch(t) { if (t === 0) { cur = -1; step(0, false); chime(0); } else step(t, true); if (t < T - 1) { timer = setTimeout(() => watch(t + 1), still.matches ? 3600 : caption(N, t).length > 2 ? 5600 : 4400); button(); } else { timer = 0; button(); if (!rest.childNodes.length) timer = setTimeout(() => { timer = 0; button(); after(); }, 3600); } }
  function after() {
    const mine = G.done.who, c = WHO[mine], url = location.origin + location.pathname + '#/' + G.id, n = G.done.n, qs = `${n} question${n === 1 ? '' : 's'}`;
    const line = right ? `The Night Before${+G.id ? ', night ' + G.id : ''}: I found out who took ${th.the} in ${qs}. ${url}` : `The Night Before${+G.id ? ', night ' + G.id : ''}: I accused the wrong person over ${th.the}. ${url}`;
    const sh = h('button.btn.line', { on: { click: async () => { try { if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ text: line }); else { await navigator.clipboard.writeText(line); sh.textContent = 'Copied'; } } catch (e) { /* thought better of it */ } } } }, 'Share');
    const lied = N.hide[mine].findIndex((x) => x && x !== 'theft' && x !== 'stash');
    rest.replaceChildren(h('div.prose', null, h('h1', { style: 'margin-top:22px' }, right ? `It was ${nameOf(N.thief)}. You were right.` : `It was ${nameOf(N.thief)}, not ${nameOf(mine)}.`),
      h('p', null, motive(N)),
      right ? h('p', null, `You got there in ${qs}. Asking exactly the right people exactly the right things, it could have been done in ${N.par}.`)
        : h('p', null, lied >= 0 ? (G.B.cells[mine][lied].asked ? `${cap(nameOf(mine))} did lie to you about ${clock(lied)}, but only to hide something else.` : `${cap(nameOf(mine))} was up to something at ${clock(lied)}, but it wasn’t this.`) : `At ${clock(N.k)}, when it went, ${nameOf(mine)} was ${pro(ROOMS[N.loc[mine][N.k]].in, mine)}.`),
      h('h2', null, 'The others who lied'), h('ul.liars', null, N.secrets.map((s) => h('li', null, s.who.map((p) => h('i', { html: dollSvg(p, 44) })), h('span', null, cap(was(s)))))),
      h('p', null, `${cap(G.told.day)} went ahead as planned.`)),
    h('div.btns', { style: 'padding-bottom:30px' }, G.id === 'small' ? h('a.btn', { href: '#/' + tonight() }, 'Now a full house') : h('a.btn', { href: '#/r' + (1 + Math.floor(Math.random() * OTHER)) }, 'Another night'), sh, +G.id && +G.id < tonight() ? h('a.btn.line', { href: '#/' + tonight() }, 'Tonight’s') : null), h('p.small', { style: 'color:var(--mute);padding-bottom:26px' }, 'There is a new night every day.', tonight() > 1 ? [' ', h('a', { href: '#/nights' }, 'Earlier nights')] : null));
  }
  if (again) { step(0); after(); button(); } else { now.replaceChildren(h('b', null, `You named ${nameOf(G.done.who)}.`), 'Now the lights come on, and you can see for yourself.'); lights(stage, () => true); for (const p of N.cast) { const [x, y, s] = posOf(0)[0][p]; at(D[p], x, y, s); } sky.replaceChildren(h('b', null, 'The night before')); cur = -1; button(); timer = setTimeout(() => watch(0), 3400); button(); }
  G.stop = stop;
}
// the way people actually walk it: through the hall, up the stairs
const DOOR = { hall: [196, 269.6, 0.62], salon: [262, 269.6, 0.62], dining: [142, 269.6, 0.62], kitchen: [66, 269.6, 0.62], '~landing': [221, 199.6, 0.6], '~corridor': [221, 134.6, 0.5] };
const route = (N, p, a, b) => (a === b ? [] : way(a, b).slice(1, -1).map((r) => DOOR[r]).filter(Boolean));
function caption(N, t) {
  const out = [h('b', null, cap(clock(t)) + '.')], n = (p) => nameOf(p), th = THING[N.thing], T_ = N.thief;
  if (t === N.k) out.push(`${cap(n(T_))} is alone ${ROOMS[N.R].in}. ${pro(th.take, T_)} `);
  else if (t === N.h) out.push(`${cap(n(T_))} hides it ${FOUND[N.X]}. `);
  for (const s of N.secrets) if (t === s.t0) out.push(cap(was(s).replace(/ was | were /, (m) => (m === ' was ' ? ' is ' : ' are ')).replace('had been outside building', 'comes in from building')) + ' ');
  if (out.length === 1) { const who = N.cast.filter((p) => N.loc[p][t] !== 'bed'), p = who[(hash(N.seed, t) % who.length)] || N.cast[0], room = N.loc[p][t]; out.push(room === 'bed' ? 'Everybody is in bed, or says so.' : `${cap(n(p))} is ${ROOMS[room].in}, ${looked(N, p, t)}. `); const pi = pianoAt(N, t); if (pi && pi !== p) out.push(`${cap(n(pi))} is at the piano.`); }
  return out;
}

// ---------------------------------------------------------------- earlier nights
function nights() {
  const s = store(), n = tonight();
  return h('div.page', null, h('div.prose', null, h('h1', null, 'Earlier nights'), h('p', null, 'Mondays and Tuesdays are easy. Weekends are not.')), h('div.nights', null, Array.from({ length: n }, (_, i) => { const id = n - i, x = s[id], d = x && x.done; let st = 'Not visited'; if (x && !d && x.asked && x.asked.length) st = `${x.asked.length + (x.hints || 0)} asked so far`; if (d) st = d.ok === undefined ? 'Finished' : d.ok ? `Solved in ${d.n}` : 'Got it wrong';
    return h('a', { href: '#/' + id }, h('b', null, `Night ${id}`), h('span', null, dayName(id)), h('i', { class: d ? (d.ok ? 'ok' : 'no') : '' }, st)); })));
}

// ---------------------------------------------------------------- finding the way in
function route_() {
  if (G && G.stop) G.stop(); sheet.hidden = true; G = null; ui = null;
  const id = location.hash.replace(/^#\/?/, '');
  if (id === 'about') { document.title = 'About · The Night Before'; main.replaceChildren(about()); scrollTo(0, 0); return; }
  document.title = 'The Night Before';
  if (id === 'nights') { main.replaceChildren(nights()); scrollTo(0, 0); return; }
  let k = id === 'small' || /^r\d{1,6}$/.test(id) ? id : String(Math.max(1, Math.min(tonight(), parseInt(id, 10) || tonight())));
  main.replaceChildren(h('p.boot', null, 'Shutting the doors…')); setTimeout(() => open(k), 30);
}
addEventListener('hashchange', route_);
$('rules').addEventListener('click', rules);
const snd = $('sound'); const lab = () => { snd.textContent = soundOn() ? 'Sound on' : 'Sound off'; snd.setAttribute('aria-pressed', String(soundOn())); }; snd.addEventListener('click', () => { sound(!soundOn()); lab(); chime(1); }); lab();
window.__n = { think, get G() { return G; }, open, talk, paint, answer, hide, accuse, reveal };
route_();
