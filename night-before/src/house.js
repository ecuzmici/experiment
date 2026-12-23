// The house. Ten rooms anyone may be in, and a bedroom each.
export const ROOMS = {
  attic: { name: 'the attic', in: 'in the attic', up: 1 }, library: { name: 'the library', in: 'in the library', up: 1 }, music: { name: 'the music room', in: 'in the music room', up: 1 },
  study: { name: 'the study', in: 'in the study', up: 1 }, kitchen: { name: 'the kitchen', in: 'in the kitchen' }, dining: { name: 'the dining room', in: 'in the dining room' },
  hall: { name: 'the hall', in: 'in the hall' }, salon: { name: 'the salon', in: 'in the salon' }, glass: { name: 'the glasshouse', in: 'in the glasshouse' }, cellar: { name: 'the cellar', in: 'down in the cellar' },
  bed: { name: 'their room', in: 'in {his} room', up: 1 },
};
export const COMMON = ['attic', 'library', 'music', 'study', 'kitchen', 'dining', 'hall', 'salon', 'glass', 'cellar'];
const EDGES = [['hall', 'salon'], ['hall', 'dining'], ['hall', 'kitchen'], ['dining', 'kitchen'], ['salon', 'glass'], ['kitchen', 'cellar'], ['hall', '~landing'], ['~landing', 'library'], ['~landing', 'music'], ['~landing', 'study'], ['~landing', '~corridor'], ['~corridor', 'bed'], ['~corridor', 'attic']];
const NEXT = {}; for (const [a, b] of EDGES) { (NEXT[a] = NEXT[a] || []).push(b); (NEXT[b] = NEXT[b] || []).push(a); }
const memo = {};
// the rooms you walk through on the way, ends not included
export function way(a, b) {
  const k = a + '>' + b; if (memo[k]) return memo[k];
  const from = { [a]: null }, q = [a];
  while (q.length) { const c = q.shift(); if (c === b) break; for (const n of NEXT[c]) if (!(n in from)) { from[n] = c; q.push(n); } }
  const full = []; for (let c = b; c !== null; c = from[c]) full.unshift(c);
  return (memo[k] = full);
}
export const through = (a, b) => (a === b ? [] : way(a, b).slice(1, -1).filter((r) => r[0] !== '~'));
export const SLOTS = 8;
export const clock = (t) => { const h = 8 + Math.floor(t / 2); return t % 2 ? `half past ${WORDS[h]}` : `${WORDS[h]} o’clock`; };
export const clockShort = (t) => (t % 2 ? `${8 + Math.floor(t / 2)}:30` : `${8 + t / 2}:00`);
const WORDS = { 8: 'eight', 9: 'nine', 10: 'ten', 11: 'eleven', 12: 'twelve' };
