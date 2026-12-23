// Sounds. A word is { s: [segments], x: index of the stressed vowel }.
// Segments are IPA strings; a vowel may carry a nasal tilde and a length mark.

const NASAL = '\u0303', LONG = 'ː';

// base vowel -> height 0..3, back 0..2, round
export const VOWELS = {
  i: [3, 0, 0], y: [3, 0, 1], ɨ: [3, 1, 0], u: [3, 2, 1],
  e: [2, 0, 0], ø: [2, 0, 1], ə: [1.6, 1, 0], o: [2, 2, 1],
  ɛ: [1, 0, 0], ɔ: [1, 2, 1], æ: [0.5, 0, 0], a: [0, 1, 0],
};

// place 0 lips .. 8 throat, manner, voice, sonority
const P = { lab: 0, dent: 2, alv: 3, post: 4, pal: 5, vel: 6, uvu: 7, glo: 8, labvel: 6.4 };
const M = { stop: 0, affr: 1, fric: 2, nas: 3, lat: 4, rho: 5, gli: 6 };
const SON = [0, 0, 1, 2, 3, 3.5, 4];
export const CONS = {};
const c = (sym, place, manner, voice) => { CONS[sym] = { place: P[place], pl: place, manner: M[manner], mn: manner, voice, son: SON[M[manner]] }; };
c('p', 'lab', 'stop', 0); c('b', 'lab', 'stop', 1); c('t', 'alv', 'stop', 0); c('d', 'alv', 'stop', 1);
c('k', 'vel', 'stop', 0); c('g', 'vel', 'stop', 1); c('ʔ', 'glo', 'stop', 0);
c('kʷ', 'labvel', 'stop', 0); c('gʷ', 'labvel', 'stop', 1);
c('ts', 'alv', 'affr', 0); c('dz', 'alv', 'affr', 1); c('tʃ', 'post', 'affr', 0); c('dʒ', 'post', 'affr', 1);
c('ɸ', 'lab', 'fric', 0); c('β', 'lab', 'fric', 1); c('f', 'lab', 'fric', 0); c('v', 'lab', 'fric', 1);
c('θ', 'dent', 'fric', 0); c('ð', 'dent', 'fric', 1); c('s', 'alv', 'fric', 0); c('z', 'alv', 'fric', 1);
c('ʃ', 'post', 'fric', 0); c('ʒ', 'post', 'fric', 1); c('x', 'vel', 'fric', 0); c('ɣ', 'vel', 'fric', 1);
c('xʷ', 'labvel', 'fric', 0); c('h', 'glo', 'fric', 0); c('ɬ', 'alv', 'fric', 0);
c('m', 'lab', 'nas', 1); c('n', 'alv', 'nas', 1); c('ɲ', 'pal', 'nas', 1); c('ŋ', 'vel', 'nas', 1);
c('l', 'alv', 'lat', 1); c('ʎ', 'pal', 'lat', 1); c('r', 'alv', 'rho', 1); c('ʁ', 'uvu', 'rho', 1);
c('j', 'pal', 'gli', 1); c('w', 'labvel', 'gli', 1);

// ---- vowels ----
const vcache = new Map();
function vinfo(seg) {
  let v = vcache.get(seg);
  if (v === undefined) {
    const base = seg[0];
    const f = VOWELS[base];
    v = f ? { base, long: seg.includes(LONG), nasal: seg.includes(NASAL), h: f[0], b: f[1], r: f[2] } : null;
    vcache.set(seg, v);
  }
  return v;
}
export const isV = (seg) => seg !== undefined && vinfo(seg) !== null;
export const isC = (seg) => seg !== undefined && CONS[seg] !== undefined;
export const vi = vinfo;
export const mkV = (base, long, nasal) => base + (nasal ? NASAL : '') + (long && !nasal ? LONG : '');
export const reV = (seg, base) => { const v = vinfo(seg); return mkV(base, v.long, v.nasal); };
export const isFront = (seg) => { const v = seg && vinfo(seg); return v ? v.b === 0 && v.base !== 'æ' : seg === 'j'; };
export const isBack = (seg) => { const v = seg && vinfo(seg); return v ? v.b === 2 : seg === 'w'; };
export const son = (seg) => (isV(seg) ? 6 : CONS[seg].son);
export const isObs = (seg) => isC(seg) && CONS[seg].manner <= 2;
export const isStop = (seg) => isC(seg) && CONS[seg].manner === 0;
export const isNas = (seg) => isC(seg) && CONS[seg].mn === 'nas';
export const isLiq = (seg) => isC(seg) && (CONS[seg].mn === 'lat' || CONS[seg].mn === 'rho');
export const isGli = (seg) => seg === 'j' || seg === 'w';

const VOICED = { p: 'b', t: 'd', k: 'g', 'kʷ': 'gʷ', ts: 'dz', 'tʃ': 'dʒ', 'ɸ': 'β', f: 'v', 'θ': 'ð', s: 'z', 'ʃ': 'ʒ', x: 'ɣ' };
const UNVOICED = Object.fromEntries(Object.entries(VOICED).map(([a, b]) => [b, a]));
export const voice = (seg) => VOICED[seg] || seg;
export const unvoice = (seg) => UNVOICED[seg] || seg;

// ---- rewriting ----
// fn(seg, i, s, w) returns: undefined (keep), '' (delete), a string, or an array.
export function rewrite(w, fn) {
  const s = w.s, out = [];
  let x = -1, changed = false;
  for (let i = 0; i < s.length; i++) {
    const r = fn(s[i], i, s, w);
    if (r === undefined || r === s[i]) {
      if (i === w.x) x = out.length;
      out.push(s[i]);
      continue;
    }
    changed = true;
    if (r === '') { if (i === w.x) x = -2 - out.length; continue; }
    if (Array.isArray(r)) {
      if (i === w.x) {
        let k = r.length - 1;
        while (k > 0 && !isV(r[k])) k--;
        x = out.length + k;
      }
      for (const q of r) out.push(q);
    } else {
      if (i === w.x) x = out.length;
      out.push(r);
    }
  }
  if (!changed) return w;
  return fixStress({ s: out, x });
}

function fixStress(w) {
  if (w.x >= 0 && isV(w.s[w.x])) return w;
  const at = w.x < -1 ? -2 - w.x : w.x;
  let best = -1, bd = 99;
  for (let i = 0; i < w.s.length; i++) {
    if (!isV(w.s[i])) continue;
    const d = Math.abs(i - at) + (vinfo(w.s[i]).base === 'ə' ? 0.5 : 0);
    if (d < bd) { bd = d; best = i; }
  }
  return { s: w.s, x: best };
}

export const vowelCount = (w) => { let n = 0; for (const q of w.s) if (isV(q)) n++; return n; };
export const key = (w) => w.s.join('') + '|' + w.x;

// ---- repair: what any mouth does to an awkward sequence ----
const PLACE_NASAL = { lab: 'm', dent: 'n', alv: 'n', post: 'n', pal: 'ɲ', vel: 'ŋ', labvel: 'ŋ', uvu: 'ŋ', glo: null };

function onsetOK(a, b) {
  if (a === b) return false;
  const A = CONS[a], B = CONS[b];
  if ((a === 's' || a === 'ʃ') && !(b === 'ʃ' || b === 's' || b === 'z' || b === 'ʒ' || b === 'ʁ')) return true;
  if (A.manner <= 2 && a !== 'ʔ' && a !== 'h') {
    if (b === 'j') return a !== 'tʃ' && a !== 'dʒ' && a !== 'ʃ' && a !== 'ʒ';
    if (b === 'w') return A.pl !== 'lab' && A.pl !== 'labvel';
    if (B.mn === 'rho') return A.pl !== 'post' || a === 'ʃ';
    if (B.mn === 'lat') return b === 'l' && (A.pl === 'lab' || A.pl === 'vel' || a === 's' || a === 'x');
    return false;
  }
  if (A.manner === 3 && (b === 'j' || b === 'w')) return !(a === 'm' && b === 'w') && !(a === 'ɲ');
  if ((a === 'l' || a === 'r' || a === 'ʁ') && b === 'j') return true;
  return false;
}
function codaOK(a, b) {
  if (a === b) return false;
  const A = CONS[a], B = CONS[b];
  if (A.son > B.son && B.son <= 2) return b !== 'h' && b !== 'ʔ' && a !== 'h';
  if (A.manner <= 2 && a !== 'ʔ' && a !== 'h' && (b === 's' || b === 't' || b === 'd' || b === 'z' || b === 'ʃ') && a !== b && !(A.manner === 1)) return CONS[a].pl !== CONS[b].pl;
  return false;
}

export function repair(w0) {
  let w = w0;
  for (let pass = 0; pass < 5; pass++) {
    const before = w;
    // neighbouring consonants settle their differences
    w = rewrite(w, (g, i, s) => {
      const n = s[i + 1], p = s[i - 1];
      if (isC(g)) {
        if (g === 't' && n === 'ʃ') return ''; // fused below
        if (g === 'ʃ' && p === 't') return 'tʃ';
        if (g === 'd' && n === 'ʒ') return '';
        if (g === 'ʒ' && p === 'd') return 'dʒ';
        if (g === 't' && n === 's' && !isC(s[i + 2])) return '';
        if (g === 's' && p === 't' && !isC(n)) return 'ts';
        if (g === 'd' && n === 'z' && isV(s[i + 2])) return '';
        if (g === 'z' && p === 'd' && isV(n)) return 'dz';
        if (g === 'j' && (p === 'tʃ' || p === 'dʒ' || p === 'ʃ' || p === 'ʒ' || p === 'ɲ' || p === 'ʎ' || p === 'j')) return '';
        if (g === 'w' && (p === 'kʷ' || p === 'gʷ' || p === 'xʷ' || p === 'w' || p === 'v' || p === 'β' || p === 'f' || p === 'ɸ' || p === 'b' || p === 'p' || p === 'm')) return '';
        if (g === 'h' && isC(p)) return '';
        if (g === 'h' && n !== undefined && isC(n)) return '';
        if (g === 'ʔ' && isC(p)) return '';
        if (isNas(g) && isObs(n) && n !== p) {
          const t = PLACE_NASAL[CONS[n].pl];
          if (t && t !== g) return t;
        }
        if (isObs(g) && isObs(n) && g !== n && g !== 'ʔ' && n !== 'ʔ' && n !== 'h') {
          const nv = CONS[n].voice;
          const q = nv ? voice(g) : unvoice(g);
          if (q !== g) return q;
        }
        if ((g === 'z' || g === 'dz') && isObs(p) && !CONS[p].voice) return unvoice(g);
        // glides beside their own vowels
        if (g === 'j' && isV(n) && vi(n).base === 'i' && isC(p)) return '';
        if (g === 'w' && isV(n) && vi(n).base === 'u' && isC(p)) return '';
        if (g === 'j' && isV(p) && vi(p).base === 'i' && !isV(n)) return '';
        if (g === 'w' && isV(p) && vi(p).base === 'u' && !isV(n)) return '';
      }
      return undefined;
    });
    // vowels in contact
    w = hiatus(w);
    // clusters
    w = clusters(w);
    if (w === before) break;
  }
  return w;
}

function hiatus(w) {
  for (let guard = 0; guard < 6; guard++) {
    const s = w.s;
    let i = -1;
    for (let k = 0; k + 1 < s.length; k++) if (isV(s[k]) && isV(s[k + 1])) { i = k; break; }
    if (i < 0) return w;
    const a = vi(s[i]), b = vi(s[i + 1]);
    const nasal = a.nasal || b.nasal;
    let rep;
    if (a.base === 'ə') rep = [s[i + 1]];
    else if (b.base === 'ə') rep = [mkV(a.base, true, a.nasal)];
    else if (a.base === b.base) rep = [mkV(a.base, true, nasal)];
    else if ((a.base === 'i' || a.base === 'y') && w.x !== i) rep = ['j', s[i + 1]];
    else if (a.base === 'u' && w.x !== i) rep = ['w', s[i + 1]];
    else if (b.h === 3 && b.b === 0) rep = [s[i], 'j'];
    else if (b.h === 3 && b.b === 2) rep = [s[i], 'w'];
    else if (a.h === 3 || (a.h === 2 && w.x !== i)) rep = [a.b === 2 ? 'w' : 'j', s[i + 1]];
    else if (w.x === i + 1) rep = [mkV(b.base, true, nasal)];
    else rep = [mkV(a.base, true, nasal)];
    const out = s.slice(0, i).concat(rep, s.slice(i + 2));
    let x = w.x;
    if (x === i || x === i + 1) { x = i; if (!isV(rep[0])) x = i + 1; }
    else if (x > i + 1) x += rep.length - 2;
    w = { s: out, x };
  }
  return w;
}

function clusters(w) {
  for (let guard = 0; guard < 8; guard++) {
    const s = w.s, n = s.length;
    let edit = null; // [index, deleteCount, insert]
    // onset
    if (n > 2 && isC(s[0]) && isC(s[1])) {
      if (isC(s[2])) edit = onsetOK(s[1], s[2]) ? [0, s[0] === 's' && s[2] !== 'j' ? 0 : 1] : [1, 1];
      if (edit && edit[1] === 0) edit = null;
      if (!edit && !onsetOK(s[0], s[1])) {
        edit = son(s[0]) >= son(s[1]) || s[0] === s[1] ? [0, 1] : [son(s[1]) > 2 ? 1 : 0, 1];
      }
    }
    // coda
    if (!edit && n > 2 && isC(s[n - 1]) && isC(s[n - 2])) {
      if (isC(s[n - 3])) edit = [n - 2, 1];
      else if (!codaOK(s[n - 2], s[n - 1])) {
        if (s[n - 2] === s[n - 1]) edit = [n - 1, 1];
        else if (son(s[n - 1]) > son(s[n - 2])) edit = isGli(s[n - 1]) ? [n - 1, 1, s[n - 1] === 'j' ? 'i' : 'u'] : [n - 1, 0, 'ə'];
        else edit = [n - 1, 1];
      }
    }
    // middles
    if (!edit) {
      for (let i = 1; i + 1 < n; i++) {
        if (isC(s[i - 1]) && isC(s[i]) && isC(s[i + 1])) {
          if (i - 1 === 0) continue; // initial, already judged
          if (s[i - 1] === s[i]) { edit = [i, 1]; break; }
          if (s[i] === s[i + 1]) { edit = [i, 1]; break; }
          if (i + 1 < n - 1 && onsetOK(s[i], s[i + 1]) && !(isC(s[i + 2]))) {
            if (son(s[i - 1]) >= 1 || isStop(s[i - 1])) continue;
          }
          edit = [i, 1]; break;
        }
      }
    }
    if (!edit) return w;
    const [at, del, ins] = edit;
    const out = s.slice();
    if (ins) out.splice(at, del, ins); else out.splice(at, del);
    let x = w.x;
    if (at < x || (at === x && ins)) x += (ins ? 1 : 0) - del;
    w = fixStress({ s: out, x });
  }
  return w;
}

// ---- how far apart two sounds, and two words, are ----
const segd = new Map();
export function segDist(a, b) {
  if (a === b) return 0;
  const k = a < b ? a + ' ' + b : b + ' ' + a;
  let d = segd.get(k);
  if (d !== undefined) return d;
  const va = vi(a), vb = vi(b);
  if (va && vb) {
    d = Math.min(1, 0.17 * Math.abs(va.h - vb.h) + 0.15 * Math.abs(va.b - vb.b) + (va.r !== vb.r ? 0.12 : 0) + (va.long !== vb.long ? 0.12 : 0) + (va.nasal !== vb.nasal ? 0.18 : 0));
  } else if (va || vb) {
    d = 1;
    if ((isGli(a) && vb.h === 3) || (isGli(b) && va.h === 3)) d = 0.5;
  } else {
    const A = CONS[a], B = CONS[b];
    d = Math.min(1, 0.11 * Math.abs(A.place - B.place) + 0.13 * Math.abs(A.manner - B.manner) * (Math.max(A.manner, B.manner) > 2 ? 1 : 0.9) + (A.voice !== B.voice ? 0.13 : 0) + ((A.manner > 2) !== (B.manner > 2) ? 0.16 : 0));
    d = Math.max(d, 0.12);
  }
  segd.set(k, d);
  return d;
}
// sounds as small integers, so that comparing words is quick
const CODE = new Map(), SYM = [], CAP = 160;
const MAT = new Float32Array(CAP * CAP).fill(-1);
function codes(w) {
  if (w.q) return w.q;
  const q = new Uint8Array(w.s.length);
  for (let i = 0; i < q.length; i++) { let k = CODE.get(w.s[i]); if (k === undefined) { k = SYM.length; SYM.push(w.s[i]); CODE.set(w.s[i], k); } q[i] = k; }
  return (w.q = q);
}
const R0 = new Float32Array(40), R1 = new Float32Array(40);
export function wordDist(a, b) {
  const s = codes(a), t = codes(b), n = s.length, m = t.length, GAP = 0.62;
  let prev = R0, cur = R1;
  for (let j = 0; j <= m; j++) prev[j] = j * GAP;
  for (let i = 1; i <= n; i++) {
    cur[0] = i * GAP;
    const si = s[i - 1] * CAP;
    for (let j = 1; j <= m; j++) {
      const k = si + t[j - 1]; let d = MAT[k];
      if (d < 0) d = MAT[k] = segDist(a.s[i - 1], b.s[j - 1]);
      let v = prev[j - 1] + d; const up = prev[j] + GAP, le = cur[j - 1] + GAP;
      if (up < v) v = up; if (le < v) v = le;
      cur[j] = v;
    }
    const x = prev; prev = cur; cur = x;
  }
  return Math.min(1, prev[m] / (0.62 * Math.max(n, m)));
}

// fit a borrowed word to the sounds a village already has
export function adapt(w, inv) {
  if (!inv || inv.size < 8) return w;
  const r = rewrite(w, (g) => {
    if (inv.has(g)) return undefined;
    let best = g, bd = 9;
    for (const q of inv) {
      if (isV(q) !== isV(g)) continue;
      const d = segDist(g, q);
      if (d < bd || (d === bd && q < best)) { bd = d; best = q; }
    }
    return best;
  });
  return r === w ? w : repair(r);
}

// ---- writing ----
const PLAIN = {
  'ʃ': 'sh', 'tʃ': 'ch', 'ʒ': 'zh', 'dʒ': 'j', 'θ': 'th', 'ð': 'dh', x: 'kh', 'ɣ': 'gh', 'ʁ': 'r', 'ŋ': 'ng', 'ɲ': 'ny', 'ʎ': 'ly',
  j: 'y', 'ɸ': 'f', 'β': 'v', 'ʔ': '’', 'kʷ': 'kw', 'gʷ': 'gw', 'xʷ': 'hw', 'ɬ': 'lh',
  y: 'ü', 'ɨ': 'ï', 'ø': 'ö', 'ə': 'ə', 'ɛ': 'è', 'ɔ': 'ò', 'æ': 'ä',
};
const MACRON = { a: 'ā', e: 'ē', i: 'ī', o: 'ō', u: 'ū', 'ü': 'ǖ', 'ö': 'ȫ', 'ä': 'ǟ', 'è': 'ḕ', 'ò': 'ṑ' };
const TILDE = { a: 'ã', e: 'ẽ', i: 'ĩ', o: 'õ', u: 'ũ' };
export function plainSeg(g) {
  const v = vi(g);
  if (!v) return PLAIN[g] || g;
  const b = PLAIN[v.base] || v.base;
  if (v.long) return MACRON[b] || (b.length === 1 ? (b + '\u0304') : b);
  if (v.nasal) return TILDE[b] || TILDE[{ 'è': 'e', 'ò': 'o' }[b]] || (b + '\u0303').normalize('NFC');
  return b;
}
export function plain(w) {
  let out = '';
  for (let i = 0; i < w.s.length; i++) {
    const g = w.s[i];
    const t = plainSeg(g);
    if (g === w.s[i + 1] && t.length > 1) out += t[0]; else out += t;
  }
  return out;
}
export const ipa = (w) => {
  const vs = vowelCount(w);
  if (vs < 2 || w.x < 0) return w.s.join('');
  // put the stress mark before the onset of the stressed syllable
  let i = w.x;
  const s = w.s;
  if (i > 0 && isC(s[i - 1])) { i--; if (i > 0 && isC(s[i - 1]) && (i === 1 || onsetOK(s[i - 1], s[i]))) i--; }
  return s.slice(0, i).join('') + 'ˈ' + s.slice(i).join('');
};
// names on the map lose the scholar's marks
export function nameOf(w) {
  let t = plain(w).replace(/ə/g, 'e').replace(/ï/g, 'y').replace(/è/g, 'e').replace(/ò/g, 'o').replace(/ḕ/g, 'ē').replace(/ṑ/g, 'ō').replace(/^’/, '');
  t = t.normalize('NFC');
  return t.charAt(0).toUpperCase() + t.slice(1);
}
