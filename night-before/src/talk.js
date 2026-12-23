// Turns what somebody knows into what they say.
import { Rng, hash } from './rng.js';
import { WHO } from './cast.js';
import { ROOMS, clock } from './house.js';
import { SECRETS, THINGS, FOUND, EVES, ANY, STASH } from './cases.js';

export const SECRET = Object.fromEntries(SECRETS.map((s) => [s.id, s]));
export const THING = Object.fromEntries(THINGS.map((s) => [s.id, s]));
export const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const BELLS = ['Eight bells', 'One bell', 'Two bells', 'Three bells', 'Four bells', 'Five bells', 'Six bells', 'Seven bells'];
// {he} {him} {his} for the person spoken of
export function pro(s, id) { const f = WHO[id].she; return s.replace(/\{he\}/g, f ? 'she' : 'he').replace(/\{He\}/g, f ? 'She' : 'He').replace(/\{him\}/g, f ? 'her' : 'him').replace(/\{his\}/g, f ? 'her' : 'his').replace(/\{His\}/g, f ? 'Her' : 'His'); }
export const nameOf = (id) => WHO[id].call;
const Name = (id) => cap(WHO[id].call);
const list = (a) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]);
const inRoom = (r) => ROOMS[r].in;

// what a person was doing, in their own words
export function doing(p, room, act) {
  if (room === 'bed') return WHO[p].bed[(act && act.bed) || 0];
  if (act && act.secret) return SECRET[act.secret].self;
  if (act && act.any !== undefined) return ANY[room][act.any][0];
  return WHO[p].rooms[room] ? WHO[p].rooms[room][0] : ANY[room][0][0];
}
// and as it looked to somebody else
export function looked(N, p, t) {
  const a = N.act[p][t], r = N.loc[p][t];
  if (a.secret) return SECRET[a.secret].seen; if (a.stash) return STASH[hash(N.seed, 'stash') % STASH.length];
  if (a.any !== undefined) return pro(ANY[r][a.any][1], p); if (WHO[p].rooms[r]) return WHO[p].rooms[r][1]; return 'keeping quiet';
}

export function say(N, a) {
  const c = WHO[a.p], r = new Rng(N.seed, a.kind, a.p, a.t ?? '', a.q ?? ''), out = [];
  const th = THING[N.thing], pick = (x) => r.pick(x), turn = (x, k) => x[(hash(N.seed, a.p, k) + a.t) % x.length]; // turn: a different one each half hour
  if (a.kind === 'time') {
    const many = a.sights.length + (a.thing ? 1 : 0) + (a.smell ? 1 : 0) + a.told.length;
    if (r.chance(many > 2 ? 0.1 : 0.34)) out.push(turn(c.open, 'open').replace('{bells}', BELLS[a.t]));
    const d = doing(a.p, a.claim, a.act);
    out.push(a.claim === 'bed' ? pick(['In my room, ', 'Up in my room, ', 'I was in my room, ']) + d + '.' : pick([cap(inRoom(a.claim)) + ', ', 'I was ' + inRoom(a.claim) + ', ']) + d + '.');
    const w = a.sights.filter((x) => x.how === 'with');
    if (w.length === 1) out.push(`${Name(w[0].who)} was there, ${looked(N, w[0].who, a.t)}.`);
    else if (w.length === 2 && looked(N, w[0].who, a.t) === looked(N, w[1].who, a.t)) out.push(`${cap(list(w.map((x) => nameOf(x.who))))} were there, ${looked(N, w[0].who, a.t)}.`);
    else if (w.length === 2) out.push(`${Name(w[0].who)} was there, ${looked(N, w[0].who, a.t)}. So was ${nameOf(w[1].who)}, ${looked(N, w[1].who, a.t)}.`);
    else if (w.length) out.push(`${cap(list(w.map((x) => nameOf(x.who))))} were all there.`);
    else if (a.alone) out.push(turn(c.alone, 'alone'));
    out.push(...passed(N, a.sights.filter((q) => q.how === 'pass'), pick));
    const gone = {}; for (const x of a.sights.filter((q) => q.how === 'went')) (gone[x.room] = gone[x.room] || []).push(x);
    for (const l of Object.values(gone)) if (l.length > 1) out.push(`${cap(list(l.map((x) => nameOf(x.who))))} went past me ${l[0].room === 'cellar' ? 'and down to the cellar' : 'into the glasshouse'}.`);
    for (const x of Object.values(gone).filter((l) => l.length === 1).map((l) => l[0])) out.push(x.room === 'cellar' ? pick([`${Name(x.who)} came through and went down to the cellar.`, `${Name(x.who)} went past me and down the cellar steps.`]) : pick([`${Name(x.who)} came through and went on into the glasshouse.`, `${Name(x.who)} went past me into the glasshouse.`]));
    if (a.thing) out.push(pick(th[a.thing]));
    if (a.smell) out.push(a.smell.trait === 'pipe' ? pick(['Somebody had just been smoking a pipe in there.', 'The air was thick with pipe smoke, and nobody there to own it.']) : pick(['It smelled of lavender, as if somebody had only just gone.', 'Someone had left a whole cloud of lavender behind.']));
    if (a.steps) out.push(a.steps.stick ? pick(['There was someone up in the attic with a stick. Tap, tap, tap.', 'I could hear a walking stick going about in the attic.']) : a.steps.many ? 'There were people moving about in the attic.' : pick(['Somebody was moving about up in the attic.', 'I heard boards creak in the attic.']));
    if (a.piano) out.push(turn(['You could hear the piano.', 'Someone was playing the piano.', 'The piano was going.'], 'piano'));
    for (const x of a.told) out.push(hearsay(x, pick));
    if (r.chance(many > 1 ? 0.06 : 0.24)) out.push(turn(c.close, 'close'));
  } else if (a.kind === 'person') {
    const q = a.q, runs = [];
    for (const x of a.sights.filter((y) => y.how === 'with')) { const l = runs[runs.length - 1]; if (l && l.room === x.room && l.to === x.t - 1) l.to = x.t; else runs.push({ ...x, from: x.t, to: x.t }); }
    for (const [how, room] of [['pass', 'hall'], ['pass', 'salon'], ['pass', 'kitchen'], ['pass', 'dining'], ['went', 'cellar'], ['went', 'glass']]) { const ts = a.sights.filter((y) => y.how === how && y.room === room); if (ts.length) runs.push({ how, room, from: ts[0].t, at: ts.map((y) => clock(y.t)) }); }
    runs.sort((x, y) => x.from - y.from);
    if (!runs.length) out.push(pro(N.cast.indexOf(q) % 3 === N.cast.indexOf(a.p) % 3 ? pick(c.none) : pick(['No, not after dinner.', 'I didn’t see {him}.', 'Not once.', 'No. Not that I noticed.', '{He} was at dinner. After that, no.']), q));
    runs.forEach((x, i) => {
      const when = x.at ? `at ${list(x.at)}` : x.from === x.to ? `at ${clock(x.from)}` : x.to === x.from + 1 ? `at ${clock(x.from)} and still at ${clock(x.to)}` : `from ${clock(x.from)} to ${clock(x.to)}`, who = i ? '{he}' : nameOf(q);
      out.push(cap(x.how === 'went' ? `${when} ${who} went past me ${x.room === 'cellar' ? 'down to the cellar' : 'into the glasshouse'}.` : x.how === 'pass' ? `${when} I passed ${i ? '{him}' : who} ${inRoom(x.room)}.` : `${when} ${who} was ${inRoom(x.room)} with me, ${looked(N, q, x.from)}.`));
    });
    if (runs.length && r.chance(0.3)) out.push('That’s all I saw of {him}.');
    for (const x of a.told) out.push(cap(pick([`{He} told me {he} was ${inRoom(x.room)} at ${clock(x.t)}, but I only have {his} word for it.`, `at ${clock(x.t)} {he} was ${inRoom(x.room)}, or so {he} said.`])));
    return tidy(out.map((s) => pro(s, q)).join(' '));
  } else if (a.kind === 'thing') {
    const h = a.obs.filter((o) => o.state === 'here').map((o) => clock(o.t)), g = a.obs.filter((o) => o.state === 'gone').map((o) => clock(o.t));
    if (!h.length && !g.length) out.push(pick([`I didn’t go into ${ROOMS[N.R].name} after dinner.`, `I couldn’t say. I wasn’t in ${ROOMS[N.R].name} again after dinner.`, `The ${th.name}? I saw it at dinner, like everybody.`]));
    if (h.length) out.push(`It was there at ${list(h)}.`); if (g.length) out.push(h.length ? `At ${list(g)} it was gone.` : pick([`At ${list(g)} it was already gone.`, `It wasn’t there at ${list(g)}.`]));
  } else if (a.stands) out.push(pick(c.stand));
  else {
    out.push(pick(c.give)); const s = SECRET[a.secret];
    out.push(cap(a.span && a.span.length > 1 ? `from ${clock(a.span[0])} until after ${clock(a.span[1])} I was ${inRoom(a.claim)}.` : `I was ${inRoom(a.claim)}.`));
    out.push(s.own.replace(/\{O\}/g, a.partner ? nameOf(a.partner) : '').replace(/\{o\}/g, a.partner ? nameOf(a.partner) : ''));
    const seen = a.sights.filter((x) => x.who !== a.partner).filter((x, i, l) => l.findIndex((z) => z.who === x.who && z.room === x.room) === i);
    for (const x of seen) if (x.how === 'with') out.push(`${Name(x.who)} was there too, ${looked(N, x.who, x.t)}.`); else if (x.how === 'went') out.push(`${Name(x.who)} went past me ${x.room === 'cellar' ? 'down to the cellar' : 'into the glasshouse'}.`);
    out.push(...passed(N, seen.filter((x) => x.how === 'pass'), pick, true));
  }
  return tidy(out.join(' '));
}
// people glimpsed on the way, gathered by room
function passed(N, l, pick, brief) {
  if (!l.length) return []; const by = {}; for (const x of l) (by[x.room] = by[x.room] || []).push(x);
  const bits = Object.entries(by).map(([room, xs]) => `${list(xs.map((x) => nameOf(x.who) + (brief || l.length > 2 ? '' : xs.length > 1 ? '' : '')))} ${inRoom(room)}` + (l.length === 1 && !brief ? `, ${looked(N, l[0].who, l[0].t)}` : ''));
  return [pick(['On my way I passed ', 'I’d gone past ', 'I passed ']) + list(bits) + '.'];
}
function hearsay(x, pick) { return pro(pick([`${Name(x.by)} was ${inRoom(x.room)} about then. At least, that’s what {he} told me.`, `${Name(x.by)} told me later {he}’d been ${inRoom(x.room)} at the time.`]), x.by); }
const tidy = (s) => s.replace(/\{his\} room/g, 'my room').replace(/\s+/g, ' ').trim();
export function fixRoom(s, id) { return pro(s, id); }

// the questions, as you would put them
export function ask(N, a) {
  if (a.kind === 'time') return `Where were you at ${clock(a.t)}?`;
  if (a.kind === 'person') return `When did you see ${nameOf(a.q)}?`;
  if (a.kind === 'thing') return `When did you see ${THING[N.thing].the}?`;
  return 'That can’t be right.';
}
export function opening(N) {
  const e = EVES.find((x) => x.id === N.eve.id) || N.eve, th = THING[N.thing], f = (s) => s.replace('{b}', nameOf(N.b));
  return { title: cap(th.the), eve: f(e.eve), day: f(e.day), lines: [
    `It was ${f(e.eve)}. The road was already under snow. At eight, when ${['', '', '', '', 'four', 'five', 'six', 'seven'][N.cast.length]} people got up from dinner, ${th.the} was ${th.where}. Everyone agrees about that.`,
    `By half past eleven it was gone. This morning it was found ${FOUND[N.X]}.`,
    'There are no tracks in the snow. It was one of them.'] };
}
export function motive(N) { const th = THING[N.thing], r = new Rng(N.seed, 'why'); return pro([].concat(r.pick(th.why.filter((w) => !Array.isArray(w) || !w.slice(1).includes(N.thief))))[0], N.thief); }
export const was = (s) => { const q = SECRET[s.id]; return `${list(s.who.map(nameOf))} ${q.was}.`; };
