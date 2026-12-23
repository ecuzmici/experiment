// Which night it is, and what is particular about it.
import { makeNight } from './night.js';
import { NIGHTS, OTHERS } from './table.js';
const DAY = 864e5, FIRST = Date.UTC(2026, 11, 24);
export const tonight = (d = new Date()) => Math.max(1, Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - FIRST) / DAY) + 1);
export const dateOf = (n) => new Date(FIRST + (n - 1) * DAY);
export const dayName = (n) => dateOf(n).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
export const OTHER = OTHERS.length;
// quiet at the start of the week, knottier towards the end of it
export function plan(n) {
  const d = dateOf(n), w = d.getUTCDay(), md = (d.getUTCMonth() + 1) * 100 + d.getUTCDate(), o = {};
  if (md === 1224) Object.assign(o, { eve: 'christmas', thing: 'star' }); if (md === 1230) o.eve = 'newyear';
  if (n === 1 || w === 1 || w === 2) Object.assign(o, { secrets: 2, max: 6, mood: 'an easy one' });
  else if (w === 6 || w === 0) Object.assign(o, { secrets: 3, min: 7, wide: 3, mood: 'a knotty one' });
  return o;
}
export const SMALL = { people: 4, secrets: 1, min: 2, max: 5 };
// the table says which try works; if it is ever wrong the search simply carries on from there
export function nightFor(id) {
  if (id === 'small') return makeNight('small', { ...SMALL, at: NIGHTS[0] || 0 });
  if (id[0] === 'r') return makeNight(id, { at: OTHERS[+id.slice(1) - 1] || 0 });
  return makeNight('n' + id, { ...plan(+id), at: NIGHTS[+id] || 0 }) || makeNight('n' + id);
}
// how long until the plough comes back, at five minutes a question
export const questions = (id) => (id === 'small' ? 18 : +id && plan(+id).wide ? 36 : 30);
