// Finds, ahead of time, which try gives a good night for each date, so that a phone doesn't have to.
// node tools/table.mjs nights 1 400 > a.json ; node tools/table.mjs others 1 500 > b.json ; node tools/table.mjs write a.json b.json
import { readFileSync, writeFileSync } from 'node:fs';
import { makeNight } from '../src/night.js';
import { plan, SMALL } from '../src/calendar.js';
const [, , what, x, y] = process.argv;
if (what === 'write') {
  const a = JSON.parse(readFileSync(x)), b = JSON.parse(readFileSync(y)), enc = (l) => `'${l.map((n) => n.toString(36)).join(' ')}'`;
  writeFileSync(new URL('../src/table.js', import.meta.url), `// Made by tools/table.mjs. Entry 0 is the small practice night, entry n is night n.\nconst read = (s) => s.split(' ').map((n) => parseInt(n, 36));\nexport const NIGHTS = read(${enc(a)});\nexport const OTHERS = read(${enc(b)});\n`);
} else {
  const out = what === 'nights' && +x === 1 ? [5200] : [], past = [];
  for (let n = +x; n <= +y; n++) {
    let at = 0, N;
    for (let g = 0; g < 80; g++) { // nobody guilty twice in a week, nothing stolen twice in a week, and never at the same time two nights running
      N = makeNight(what === 'nights' ? 'n' + n : 'r' + n, { ...(what === 'nights' ? plan(n) : {}), at }); if (!N) { at += 30000; g--; continue; }
      if (past.slice(-6).every((q) => q.thief !== N.thief) && past.slice(-6).every((q) => q.thing !== N.thing) && past.slice(-1).every((q) => q.X !== N.X && q.k !== N.k)) break; at = N.at + 1;
    }
    out.push(N.at); past.push(N); if (n % 25 === 0) console.error(what, n, new Date().toISOString().slice(11, 19));
  }
  console.log(JSON.stringify(out));
}
