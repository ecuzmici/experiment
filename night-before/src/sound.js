// A clock, some wind, and a piano in another room. Off until somebody asks for it.
let on = false, C = null, out = null, wet = null, wind = null;
export const soundOn = () => on;
export function sound(v) {
  on = v; if (v && !C) build(); if (!C) return; if (v) C.resume();
  wind.gain.cancelScheduledValues(C.currentTime); wind.gain.linearRampToValueAtTime(v ? 0.05 : 0, C.currentTime + (v ? 3 : 0.2)); out.gain.setTargetAtTime(v ? 0.8 : 0, C.currentTime, 0.05);
}
function build() {
  const A = window.AudioContext || window.webkitAudioContext; if (!A) { on = false; return; } C = new A(); out = C.createGain(); out.connect(C.destination);
  const len = Math.floor(C.sampleRate * 2.2), ir = C.createBuffer(2, len, C.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
  const rev = C.createConvolver(); rev.buffer = ir; wet = C.createGain(); wet.gain.value = 0.3; wet.connect(rev); rev.connect(out);
  const nb = C.createBuffer(1, C.sampleRate * 6, C.sampleRate), n = nb.getChannelData(0); let b = 0; for (let i = 0; i < n.length; i++) { b = b * 0.985 + (Math.random() * 2 - 1) * 0.06; n[i] = b; } for (let i = 0; i < 4000; i++) { const u = i / 4000; n[n.length - 4000 + i] = n[n.length - 4000 + i] * (1 - u) + n[i] * u; }
  const s = C.createBufferSource(); s.buffer = nb; s.loop = true; const f = C.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 360; f.Q.value = 1.6; const l = C.createOscillator(), lg = C.createGain(); l.frequency.value = 0.09; lg.gain.value = 150; l.connect(lg).connect(f.frequency); l.start(); wind = C.createGain(); wind.gain.value = 0; s.connect(f).connect(wind).connect(out); s.start();
}
function note(freq, at, dur, vol, parts, dull) {
  const t = C.currentTime + 0.03 + at, g = C.createGain(), f = C.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = dull; g.connect(f); f.connect(out); f.connect(wet);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(vol * 0.32, t + dur * 0.35); g.gain.exponentialRampToValueAtTime(0.0002, t + dur);
  for (const [m, a] of parts) { const o = C.createOscillator(), og = C.createGain(); o.frequency.value = freq * m; og.gain.value = a; o.connect(og).connect(g); o.start(t); o.stop(t + dur + 0.05); }
}
const ready = () => on && C;
const BELL = [[1, 0.6], [2.01, 0.35], [2.98, 0.16], [4.2, 0.07]], PIANO = [[1, 0.7], [2, 0.28], [3, 0.1], [4.01, 0.04]];
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
export function click() { if (ready()) { note(1900, 0, 0.05, 0.035, [[1, 1], [1.5, 0.4]], 4000); note(1400, 0.07, 0.05, 0.02, [[1, 1]], 3000); } }
// the hour in full, the half with a single stroke
export function chime(t) { if (!ready()) return; const n = t % 2 ? 1 : 8 + t / 2; for (let i = 0; i < Math.min(n, 4); i++) note(hz(t % 2 ? 64 : 57), i * 0.62, 2.4, 0.15, BELL, 2600); }
// four things people play in a house in winter, all of them long out of copyright: [midi, start, length]
const seq = (s) => { let t = 0; return s.split(' ').map((x) => { const [m, d] = x.split('/'), r = [+m, t, +d || 1]; t += r[2]; return r; }).filter((r) => r[0]); };
const TUNES = [
  { beat: 0.4, up: seq('67 67 67 69 67 67 62/2 64 62 64 66 67/2 67/2'), low: [[43, 0, 4], [47, 0, 4], [50, 4, 4], [48, 8, 4], [43, 12, 4], [50, 12, 4]] },
  { beat: 0.62, up: seq('0/1 78 81 79 78 73 71 73 74 69/3'), low: [[43, 0, 3], [59, 1, 2], [62, 1, 2], [66, 1, 2], [38, 3, 3], [57, 4, 2], [61, 4, 2], [66, 4, 2], [43, 6, 3], [59, 7, 2], [62, 7, 2], [38, 9, 3], [57, 10, 2], [61, 10, 2]] },
  { beat: 0.44, up: seq('60 65/1.5 65/.5 65 69 67/1.5 65/.5 67 69 65/1.5 65/.5 69 72 74/3'), low: [[41, 1, 4], [57, 2, 3], [48, 5, 4], [58, 6, 3], [41, 9, 4], [57, 10, 3], [46, 13, 3], [58, 13, 3]] },
  { beat: 0.46, up: seq('69 72/2 74 76/1.5 77/.5 76 74/2 71 67/1.5 69/.5 71 72/2'), low: [[45, 1, 3], [52, 2, 2], [45, 4, 3], [52, 5, 2], [43, 7, 3], [50, 8, 2], [43, 10, 3]] },
];
let until = 0; // one tune at a time
export function tune(n) { if (!ready() || C.currentTime < until) return; const T = TUNES[n % TUNES.length]; until = C.currentTime + 7; for (const [m, t, d] of T.up) note(hz(m), t * T.beat, d * T.beat + 1.1, 0.13, PIANO, 1500); for (const [m, t, d] of T.low) note(hz(m), t * T.beat, d * T.beat + 1, 0.075, PIANO, 900); }
