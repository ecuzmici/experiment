// A small formant synthesizer, after Dennis Klatt's design of 1980: a buzz for the vocal
// folds, hiss for the breath, and five resonances that move the way a mouth moves them.
// No recordings: nobody has ever said these words.
import { isV, isC, vi, CONS } from './phon.js';
import { hash } from './rng.js';

export const SR = 22050;
const FR = 110; // samples per control frame, about 5 ms

const VF = {
  i: [285, 2280, 3000], y: [290, 1880, 2150], ɨ: [330, 1640, 2350], u: [315, 780, 2250],
  e: [405, 2080, 2700], ø: [410, 1570, 2150], ə: [510, 1430, 2450], o: [440, 840, 2400],
  ɛ: [580, 1810, 2550], ɔ: [600, 930, 2450], æ: [700, 1680, 2450], a: [760, 1270, 2520],
};
// where the second and third resonances head for as each part of the mouth closes: [F2, how much the vowel pulls it, F3]
const LOCUS = { lab: [900, 0.62, 2250], dent: [1450, 0.42, 2650], alv: [1780, 0.36, 2720], post: [1950, 0.32, 2600], pal: [2200, 0.2, 2950], vel: [1550, 0.82, 2250], labvel: [780, 0.45, 2200], uvu: [1050, 0.5, 2450], glo: [1500, 1, 2500] };
// hiss: [centre, width, gain] pairs
const HISS = {
  s: [[6200, 1700, 1], [8300, 2500, 0.7]], ʃ: [[2650, 600, 1.25], [3700, 1100, 0.9], [5600, 2200, 0.35]], f: [[1400, 2500, 0.1], [7200, 5000, 0.23]], ɸ: [[1100, 1600, 0.16], [6000, 6000, 0.12]], θ: [[1700, 2200, 0.08], [6600, 3600, 0.26]],
  x: [[1500, 520, 0.62], [3300, 1300, 0.2]], 'xʷ': [[820, 420, 0.65], [2400, 1100, 0.12]], h: [[1500, 2600, 0.2], [3400, 2600, 0.14]], ɬ: [[2500, 700, 0.5], [4600, 1900, 0.7]], ʁ: [[1200, 500, 0.14], [2600, 1000, 0.05]],
};
const BURST = { lab: [[900, 1300, 0.5], [2600, 3500, 0.2]], alv: [[4200, 1900, 1], [6000, 2500, 0.6]], vel: [[1700, 500, 1.1], [3500, 1200, 0.25]], labvel: [[1050, 450, 1], [2500, 1200, 0.2]], glo: [[1500, 2500, 0.15], [3000, 3000, 0.1]] };
const FLAT = { v: 'f', β: 'ɸ', ð: 'θ', z: 's', ʒ: 'ʃ', ɣ: 'x' };

function plan(word, rate) {
  // one entry per sound: what it is, how long, and where the resonances sit
  const s = word.s, out = [], nV = s.filter(isV).length; let vi_ = 0;
  for (let i = 0; i < s.length; i++) {
    const g = s[i], v = vi(g), last = i === s.length - 1;
    if (v) {
      vi_++;
      let d = i === word.x ? 0.142 : 0.092; if (nV === 1) d = 0.165; if (v.long) d *= 1.62; if (v.nasal) d *= 1.25; if (v.base === 'ə') d *= 0.8; if (last) d *= 1.28; if (isC(s[i + 1]) && CONS[s[i + 1]].voice) d *= 1.1;
      out.push({ g, v, d: d / rate, F: VF[v.base], st: i === word.x, vn: vi_ });
      continue;
    }
    if (g === s[i - 1]) { const p = out[out.length - 1]; p.d *= 1.85; p.gem = true; continue; }
    const C = CONS[g], stop = C.manner === 0, affr = C.manner === 1;
    let d = stop ? 0.078 : affr ? 0.125 : C.manner === 2 ? (C.voice ? 0.075 : 0.102) : C.mn === 'nas' ? (i === 0 ? 0.095 : 0.08) : C.mn === 'gli' ? 0.062 : 0.062;
    if (g === 'h') d = 0.066; if (g === 'r') d = isV(s[i - 1]) && isV(s[i + 1]) ? 0.042 : 0.07; if (last && !stop) d *= 1.35; if (i > 0 && isC(s[i - 1])) d *= 0.86; if (i === 0 && stop) d = 0.05;
    out.push({ g, C, d: d / rate });
  }
  return out;
}

// render a list of words to samples; every parameter is plain numbers so it can be tested outside a browser
export function render(words, voice) {
  const vt = voice.tract || 1, f0b = voice.f0 || 118, rate = voice.rate || 1, sr = SR;
  const segs = []; words.forEach((w, k) => { if (k) segs.push({ sil: true, d: words.length > 3 ? 0.2 : 0.075, gap: true }); segs.push(...plan(w, rate)); });
  segs.unshift({ sil: true, d: 0.03 }); segs.push({ sil: true, d: 0.12 });
  let T = 0; for (const q of segs) { q.t0 = T; T += q.d; q.t1 = T; }
  const N = Math.ceil(T * sr), nf = Math.ceil(N / FR) + 1, dt = FR / sr;
  const P = { f0: new Float32Array(nf), av: new Float32Array(nf), ah: new Float32Array(nf), F1: new Float32Array(nf), F2: new Float32Array(nf), F3: new Float32Array(nf), nz: new Float32Array(nf), b1: new Float32Array(nf) };
  // resonance targets for consonants borrow from the vowels beside them
  const vowelNear = (i, dir) => { for (let k = i + dir; k >= 0 && k < segs.length; k += dir) { if (segs[k].v) return segs[k].F; if (segs[k].gap) break; } return null; };
  const edge = (q, F) => { const L = LOCUS[q.C.pl] || LOCUS.alv; const f = F || [500, 1500, 2500]; const f1 = q.C.manner <= 2 ? (q.C.voice ? 250 : 300) : q.C.mn === 'nas' ? 290 : 330; let l2 = L[0]; if (q.C.pl === 'vel') l2 = f[1] > 1500 ? 2150 : 1150; return [f1, l2 + (f[1] - l2) * L[1], L[2] + (f[2] - L[2]) * 0.35]; };
  const son = { l: [350, 1250, 2750], ʎ: [300, 2150, 2850], r: [430, 1380, 1880], ʁ: [470, 1100, 2350], j: [275, 2290, 3050], w: [310, 690, 2200] };
  segs.forEach((q, i) => {
    if (q.v) { q.a = q.b = q.F; return; }
    if (q.sil) return;
    const pv = vowelNear(i, -1), nx = vowelNear(i, 1);
    if (son[q.g]) { const S0 = son[q.g], mix = (f) => (f ? S0.map((x, k) => x + (f[k] - x) * (q.g === 'l' ? 0.18 : q.g === 'r' ? 0.25 : 0.1)) : S0); q.a = mix(pv || nx); q.b = mix(nx || pv); return; }
    q.a = edge(q, pv || nx); q.b = edge(q, nx || pv);
  });
  segs.forEach((q, i) => { if (q.sil) { const p = segs[i - 1], n = segs[i + 1]; q.a = (p && p.b) || (n && n.a); q.b = (n && n.a) || (p && p.b); } });
  const smooth = (x) => x * x * (3 - 2 * x);
  const noise = []; // [t0, t1, kind, gain]
  let k = 0;
  const total = segs[segs.length - 1].t0;
  for (let f = 0; f < nf; f++) {
    const t = f * dt; while (k < segs.length - 1 && t >= segs[k].t1) k++;
    const q = segs[k], prev = segs[k - 1], next = segs[k + 1];
    // formants: hold the target, glide near the edges
    const isN = (z) => z && z.C && z.C.mn === 'nas', nearN = (t - q.t0 < q.d / 2) ? isN(prev) : isN(next);
    const tr = q.v ? Math.min(nearN ? 0.024 : 0.055, q.d * 0.42) : q.C && q.C.manner > 2 ? Math.min(0.022, q.d * 0.4) : 0;
    let F = q.a;
    if (q.v || (q.C && q.C.manner > 2)) {
      const bIn = prev && !prev.sil ? (prev.v ? null : prev.b) : null, bOut = next && !next.sil ? (next.v ? null : next.a) : null;
      const u = (t - q.t0) / q.d; const body = q.a.map((x, j) => x + (q.b[j] - x) * u);
      F = body;
      const mid = (A, B, w) => A.map((x, j) => x + (B[j] - x) * w);
      if (t - q.t0 < tr && prev && !prev.sil) { const w = smooth((t - q.t0) / tr); const from = bIn || prev.b || body; F = mid(q.v ? from : mid(from, body, 0.5), body, w); }
      if (q.t1 - t < tr && next && !next.sil) { const w = smooth((q.t1 - t) / tr); const to = bOut || next.a || body; F = mid(q.v ? to : mid(to, body, 0.5), F, w); }
    } else { const u = Math.min(1, Math.max(0, (t - q.t0) / q.d)); F = q.a.map((x, j) => x + (q.b[j] - x) * u); }
    P.F1[f] = F[0] * vt; P.F2[f] = F[1] * vt; P.F3[f] = F[2] * vt;
    // voicing and breath
    let av = 0, ah = 0, nz = 0, b1 = 70;
    if (q.v) { av = q.st ? 1 : 0.78; if (q.v.nasal) { nz = 1; b1 = 160; } if (next && next.C && next.C.mn === 'nas') nz = Math.max(nz, 0.7 * Math.max(0, 1 - (q.t1 - t) / 0.07)); if (prev && prev.C && prev.C.mn === 'nas') nz = Math.max(nz, 0.7 * Math.max(0, 1 - (t - q.t0) / 0.05)); }
    else if (q.C) {
      const C = q.C;
      if (C.manner === 0 || C.manner === 1) { const rel = q.t1 - t; av = C.voice ? 0.16 * Math.min(1, rel / 0.03) + 0.05 : 0; b1 = C.voice ? 60 : 200; }
      else if (C.manner === 2) { av = C.voice ? 0.42 : 0; if (q.g === 'h') { ah = 1.1; b1 = 260; } }
      else if (C.mn === 'nas') { av = 0.8; nz = 1.5; b1 = 70; }
      else if (q.g === 'r') { const u = (t - q.t0) / q.d, taps = q.gem || q.d > 0.06 ? (q.gem ? 3 : 2) : 1; av = 0.62 * (1 - 0.88 * Math.max(0, Math.sin(Math.PI * ((u * taps) % 1))) ** 2); }
      else av = q.g === 'ʁ' ? 0.5 : 0.62;
    }
    // breath after a voiceless stop
    if (q.v || (q.C && q.C.manner > 2)) if (prev && prev.C && prev.C.manner === 0 && !prev.C.voice && prev.g !== 'ʔ') { const vot = prev.gem ? 0.016 : prev.C.pl === 'vel' ? 0.036 : 0.028, x = t - q.t0; if (x < vot) { ah = 0.8; av *= 0.08; b1 = 220; } }
    P.av[f] = av; P.ah[f] = ah; P.nz[f] = nz; P.b1[f] = b1;
    // tune: each word rises to its stress and the whole falls
    const decl = 1.09 - 0.2 * Math.min(1, t / Math.max(0.5, total));
    P.f0[f] = f0b * decl;
  }
  // stress bumps
  for (const q of segs) if (q.v && q.st) { const c = q.t0 + q.d * 0.45, wd = 0.13; for (let f = 0; f < nf; f++) { const x = (f * dt - c) / wd; if (x > -2.5 && x < 2.5) P.f0[f] *= 1 + 0.17 * Math.exp(-x * x * 1.6); } }
  // soften steps in voicing
  for (const key of ['av', 'ah', 'nz']) { const a = P[key], b = Float32Array.from(a); for (let f = 1; f < nf - 1; f++) b[f] = 0.25 * a[f - 1] + 0.5 * a[f] + 0.25 * a[f + 1]; P[key] = b; }

  // hisses and bursts
  segs.forEach((q, i) => {
    if (!q.C) return; const C = q.C, g = q.g, next = segs[i + 1];
    if (C.manner === 2) { const kind = FLAT[g] || g; if (HISS[kind]) noise.push([q.t0 - 0.008, q.t1 + 0.012, HISS[kind], (C.voice ? 0.42 : 1), 0.028]); }
    if (g === 'ʁ') noise.push([q.t0, q.t1, HISS.ʁ, 1, 0.02]);
    if (C.manner === 0) { const pl = BURST[C.pl] ? C.pl : 'alv'; let B = BURST[pl]; const F = next && next.v ? next.F : null; if ((pl === 'vel') && F) B = [[Math.max(1100, Math.min(3000, F[1] * 1.08)), 480, 1.1], [3700, 1200, 0.25]]; const final = !next || next.sil; noise.push([q.t1 - 0.004, q.t1 + (final ? 0.03 : 0.013), B, (C.voice ? 0.5 : 0.85) * (final ? 0.6 : 1), 0.003]); }
    if (C.manner === 1) { const kind = g === 'ts' || g === 'dz' ? 's' : 'ʃ'; const cl = q.d * 0.45; noise.push([q.t0 + cl, q.t1 + 0.012, HISS[kind], C.voice ? 0.55 : 1, 0.008]); }
  });

  // ---- the samples
  const y = new Float32Array(N);
  let seed = 12345; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 2147483648 - 1; };
  const res = () => ({ a: 0, b: 0, c: 0, y1: 0, y2: 0 });
  const setR = (r, F, B) => { const c = -Math.exp(-2 * Math.PI * B / sr), b = 2 * Math.exp(-Math.PI * B / sr) * Math.cos(2 * Math.PI * F / sr); r.c = c; r.b = b; r.a = 1 - b - c; };
  const run = (r, x) => { const o = r.a * x + r.b * r.y1 + r.c * r.y2; r.y2 = r.y1; r.y1 = o; return o; };
  const R = [res(), res(), res(), res(), res()], NP = res(), Z = { a: 0, b: 0, c: 0, x1: 0, x2: 0 }, Y = { a: 1, b: 0, c: 0, x1: 0, x2: 0 }, YP = res();
  setR(R[3], 3400 * vt, 180); setR(R[4], 4300 * vt, 220); const R6 = res(), R7 = res(); setR(R6, Math.min(5600 * vt, 7000), 420); setR(R7, 8200, 900); setR(NP, 270, 100);
  let ph = 0, lp = 0, flut = 0;
  for (let n = 0; n < N; n++) {
    const f = Math.floor(n / FR), u = (n % FR) / FR;
    if (n % 22 === 0) {
      const L = (a) => a[f] + (a[f + 1] - a[f]) * u;
      const nn = L(P.nz), dull = Math.max(0, nn - 1);
      setR(R[0], L(P.F1), L(P.b1)); setR(R[1], L(P.F2), 75 + 190 * dull); setR(R[2], L(P.F3), 115 + 170 * dull);
      { const t = { a: 0, b: 0, c: 0 }; setR(t, 1250 * vt, 3000 - 2750 * dull); Y.a = 1 / t.a; Y.b = -t.b / t.a; Y.c = -t.c / t.a; setR(YP, 1250 * vt, 3000 - 1900 * dull); }
      const fz = 270 + 190 * Math.min(1, nn), t = { a: 0, b: 0, c: 0 }; setR(t, fz, 100); Z.a = 1 / t.a; Z.b = -t.b / t.a; Z.c = -t.c / t.a;
      flut = 1 + 0.006 * (Math.sin(2 * Math.PI * 12.7 * n / sr) + Math.sin(2 * Math.PI * 7.1 * n / sr) + Math.sin(2 * Math.PI * 4.7 * n / sr));
    }
    const lerp = (a) => a[f] + (a[f + 1] - a[f]) * u;
    const f0 = lerp(P.f0) * flut, av = lerp(P.av), ah = lerp(P.ah);
    ph += f0 / sr; if (ph >= 1) ph -= 1;
    const oq = 0.62; let g = 0; if (ph < oq) { const x = ph / oq; g = (2 * x - 3 * x * x) * 2.4; } // slope of the airflow through the folds
    const w = rnd(); lp = 0.7 * lp + 0.3 * w;
    let x = g * av + lp * ah * 0.55 + (ph < oq ? w * 0.022 * av : 0);
    const zx = Z.a * x + Z.b * Z.x1 + Z.c * Z.x2; Z.x2 = Z.x1; Z.x1 = x; x = run(NP, zx);
    const zy = Y.a * x + Y.b * Y.x1 + Y.c * Y.x2; Y.x2 = Y.x1; Y.x1 = x; x = run(YP, zy);
    x = run(R7, run(R6, run(R[4], run(R[3], run(R[2], run(R[1], run(R[0], x)))))));
    y[n] = x * 0.5;
  }
  for (const [a, b, bands, gain, ramp] of noise) {
    const n0 = Math.max(0, Math.floor(a * sr)), n1 = Math.min(N, Math.ceil(b * sr)), rs = bands.map(([F, B, G2]) => { const r = res(); setR(r, Math.min(F * (0.5 + 0.5 * vt), sr * 0.46), B); return [r, G2 / Math.sqrt(B / 1000)]; });
    for (let n = n0; n < n1; n++) {
      const e = Math.min(1, (n - n0) / (ramp * sr), (n1 - n) / (Math.max(0.006, ramp) * sr)), w = rnd(); let s = 0;
      for (const [r, G2] of rs) { r.y0 = r.y1; const c = Math.sqrt((1 + r.c) * 1); const o = c * w * 0.55 + r.b * r.y1 + r.c * r.y2; r.y2 = r.y1; r.y1 = o; s += o * G2 * 0.16; }
      y[n] += s * gain * e;
    }
  }
  // take out the rumble, brighten a little, set the level
  let px = 0, py = 0, pk = 0; for (let n = 0; n < N; n++) { const x = y[n], o = x - px + 0.994 * py; px = x; py = o; y[n] = o; }
  let last = 0; for (let n = 0; n < N; n++) { const x = y[n]; y[n] = x - 0.68 * last; last = x; pk = Math.max(pk, Math.abs(y[n])); }
  let e = 0, m = 0; for (let n = 0; n < N; n++) if (Math.abs(y[n]) > pk * 0.05) { e += y[n] * y[n]; m++; }
  const lim = 0.2 / (Math.sqrt(e / (m || 1)) || 1); for (let n = 0; n < N; n++) y[n] = 0.95 * Math.tanh(y[n] * lim);
  return y;
}

// ---------------------------------------------------------------- playing it
let ctx = null, src = null, wet = null;
export function voiceFor(seed, i) {
  const h = hash(seed, 'voice', i), a = (h % 1000) / 1000, b = ((h >>> 10) % 1000) / 1000;
  return a < 0.5 ? { f0: 96 + 48 * a * 2, tract: 0.98 + 0.05 * b, rate: 0.9 + 0.12 * b } : { f0: 172 + 50 * (a - 0.5) * 2, tract: 1.12 + 0.06 * b, rate: 0.9 + 0.12 * b };
}
export function hush() { if (src) { try { src.stop(); } catch (e) { /* already over */ } src = null; } }
export function speak(words, voice) {
  const ws = words.filter((w) => w && w.s && w.s.length); if (!ws.length) return 0;
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return 0;
  if (!ctx) {
    ctx = new AC();
    if (navigator.audioSession) try { navigator.audioSession.type = 'playback'; } catch (e) { /* fine */ }
    // a small stone room
    const n = Math.floor(ctx.sampleRate * 0.7), ir = ctx.createBuffer(2, n, ctx.sampleRate); let s = 99;
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < n; i++) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; d[i] = (s / 2147483648 - 1) * Math.exp(-i / (ctx.sampleRate * 0.11)); } }
    const cv = ctx.createConvolver(), g = ctx.createGain(); cv.buffer = ir; g.gain.value = 0.16; cv.connect(g); g.connect(ctx.destination); wet = cv;
  }
  if (ctx.state === 'suspended') ctx.resume();
  hush();
  const y = render(ws, voice), buf = ctx.createBuffer(1, y.length, SR); buf.copyToChannel(y, 0);
  src = ctx.createBufferSource(); src.buffer = buf; const g = ctx.createGain(); g.gain.value = 0.9; src.connect(g); g.connect(ctx.destination); g.connect(wet); src.start();
  return buf.duration;
}
