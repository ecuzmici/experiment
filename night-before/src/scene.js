// The house with its front taken off. 390 wide, 336 tall.
import { COAT, doll } from './people.js';
export const W = 390, H = 336;
const r = (x, y, w, h, f, o = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" ${o}/>`;
const c = (x, y, q, f, o = '') => `<circle cx="${x}" cy="${y}" r="${q}" fill="${f}" ${o}/>`;
const e = (x, y, a, b, f, o = '') => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" ${o}/>`;
const p = (d, f = 'none', o = '') => `<path d="${d}" fill="${f}" ${o}/>`;
const l = (d, s, w = 1, o = '') => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${o}/>`;
const g = (x, y, s) => `<g transform="translate(${x} ${y})">${s}</g>`;

// room: x, y, width, height, and the stretch of floor people stand on
export const BOX = {
  attic: [40, 24, 264, 68, 96, 250], library: [24, 141, 97, 61, 34, 84], music: [124, 141, 95, 61, 44, 88], study: [222, 141, 98, 61, 12, 62],
  kitchen: [24, 206, 80, 66, 30, 72], dining: [107, 206, 70, 66, 10, 62], hall: [180, 206, 56, 66, 10, 48], salon: [239, 206, 81, 66, 12, 70], glass: [323, 212, 56, 60, 9, 47], cellar: [24, 278, 128, 38, 40, 116],
};
export const bedBox = (i, n) => { const w = 296 / n; return [24 + i * w, 97, w, 40]; };

const shelf = (x, y, w, cols) => { let s = r(x, y, w, 1.6, '#5b3a2a'), k = 0, a = x + 1.5; while (a < x + w - 3) { const h = 6 + (k * 7) % 4, b = 2 + (k * 5) % 3 * 0.6; s += r(a, y - h, b, h, cols[k % cols.length]); a += b + 0.5; k++; } return s; };
const win = (x, y, w, h, cur) => r(x - 1.5, y - 1.5, w + 3, h + 3, '#f4ead6') + r(x, y, w, h, '#1d3052') + c(x + w * 0.3, y + h * 0.4, 0.7, '#fff') + c(x + w * 0.7, y + h * 0.65, 0.7, '#fff') + c(x + w * 0.6, y + h * 0.2, 0.5, '#fff') + l(`M${x + w / 2} ${y}V${y + h}M${x} ${y + h / 2}H${x + w}`, '#f4ead6', 0.9) + (cur ? p(`M${x - 3} ${y - 3}Q${x + 3} ${y + h / 2} ${x - 3} ${y + h + 3}ZM${x + w + 3} ${y - 3}Q${x + w - 3} ${y + h / 2} ${x + w + 3} ${y + h + 3}Z`, cur) + l(`M${x - 4} ${y - 3}H${x + w + 4}`, '#6b4a30', 1.4) : '');
const frame = (x, y, w, h, f) => r(x, y, w, h, '#c99a4a') + r(x + 1.2, y + 1.2, w - 2.4, h - 2.4, f);
const candle = (x, y) => r(x - 0.7, y - 5, 1.4, 5, '#fbf5e4') + e(x, y - 6.4, 0.9, 1.7, '#ffcf5a', 'class="fl"');
const floor = (w, h, f, d) => r(0, h - 5, w, 5, f) + l(Array.from({ length: Math.floor(w / 14) }, (_, i) => `M${7 + i * 14} ${h - 5}v5`).join(''), d, 0.6);

const DRAW = {
  kitchen: (w, h) => r(0, 0, w, h, '#e3b04b') + r(0, h - 27, w, 22, '#f3d68e') + l(Array.from({ length: 10 }, (_, i) => `M${i * 8 + 4} ${h - 27}v22`).join('') + `M0 ${h - 16}H${w}`, '#e3b04b', 0.7) + floor(w, h, '#9c5a3c', '#7f4630')
    + r(4, h - 27, 24, 22, '#2e3240') + r(6.5, h - 18, 11, 9.5, '#191b26') + p(`M8 ${h - 9}q1.4 -5 4 -2q2.4 -4 4 2z`, '#f28a2e', 'class="fl"') + c(23, h - 20, 1.2, '#c9cdd6') + c(23, h - 15, 1.2, '#c9cdd6') + r(3, h - 28.6, 26, 2.2, '#4a5064') + p(`M7 ${h - 28.6}v-6.4h9v6.4z`, '#b5473c') + l(`M6 ${h - 33}h11`, '#d86a58', 1.2) + r(20, 0, 5, h - 28.6, '#3a3f50')
    + r(30, 17, 22, 1.8, '#6b4a30') + [33, 38, 43].map((x, i) => r(x, 11.4, 3.8, 5.6, ['#b5473c', '#5d8a72', '#f4ead6'][i])).join('') + l('M57 3h18', '#6b4a30', 1.3) + [59, 65, 71].map((x, i) => l(`M${x} 3v${4 + i}`, '#8a8f9c', 0.8) + e(x, 9.4 + i, 2.7, 3, ['#c77b4a', '#8a8f9c', '#c77b4a'][i])).join('')
    + win(58, 19, 14, 13) + r(48, h - 18, 30, 2.4, '#8b5a3a') + r(50, h - 16, 2, 11, '#6b4028') + r(74, h - 16, 2, 11, '#6b4028') + e(57, h - 20.4, 4.6, 2.6, '#d99b56') + e(68, h - 19.4, 3, 1.4, '#f4ead6'),
  dining: (w, h) => r(0, 0, w, h, '#a8443a') + l(Array.from({ length: 9 }, (_, i) => `M${i * 8 + 3} 0V${h - 5}`).join(''), '#b8564a', 1.6) + r(0, h - 22, w, 1.6, '#7f2f2a') + floor(w, h, '#7a4a30', '#613820')
    + frame(6, 9, 11, 13, '#5d7a8a') + p('M8 20q3 -7 7 0z', '#3d5866') + l('M35 0V8', '#d9b45c', 1) + p('M26 13Q35 5 44 13Z', '#d9b45c') + [28, 35, 42].map((x) => candle(x, 13)).join('')
    + r(51, h - 24, 17, 19, '#5c3524') + r(52.6, h - 21, 6.4, 7.4, '#74452f') + r(60, h - 21, 6.4, 7.4, '#74452f') + r(50, h - 25.4, 19, 1.8, '#74452f')
    + p(`M8 ${h - 17}H46L48 ${h - 7}H6Z`, '#f7f1e3') + l(`M8 ${h - 17}H46`, '#fff', 1.4) + l(`M14 ${h - 16}l-1 8M22 ${h - 16}v8M32 ${h - 16}v8M40 ${h - 16}l1 8`, '#dcd2bd', 0.7) + e(14, h - 18, 3, 0.9, '#fff') + e(40, h - 18, 3, 0.9, '#fff'),
  hall: (w, h) => r(0, 0, w, h, '#7d9a76') + l(Array.from({ length: 7 }, (_, i) => `M${i * 8 + 4} 0V${h - 5}`).join(''), '#8ba884', 1) + floor(w, h, '#c9b08a', '#a98f68') + p(`M20 ${h - 5}L52 12V${h - 5}Z`, '#5c3524', 'opacity=".28"') + Array.from({ length: 7 }, (_, i) => r(20 + i * 5, h - 5 - (i + 1) * 6.8, 36 - i * 5, 1.5, '#6b4028') + r(20 + i * 5, h - 5 - (i + 1) * 6.8, 1.2, 6.8, '#8b5a3a')).join('') + l(`M19 ${h - 19}L52 2`, '#5c3524', 1.7) + Array.from({ length: 6 }, (_, i) => l(`M${22 + i * 5.4} ${h - 20.6 - i * 7.1}v10`, '#5c3524', 0.8)).join('')
    + r(2, h - 42, 11, 37, '#6b4028') + p(`M1 ${h - 42}Q7.5 ${h - 51} 14 ${h - 42}Z`, '#7f4f33') + c(7.5, h - 35.6, 4, '#fbf5e4') + l(`M7.5 ${h - 35.6}V${h - 38.4}M7.5 ${h - 35.6}l2 1`, '#1d2238', 0.9) + r(5, h - 28, 5, 18, '#3a2318') + l(`M7.5 ${h - 28}v11`, '#e0b33b', 0.8, 'class="pend"') + c(7.5, h - 16, 1.7, '#e0b33b', 'class="pend"') + r(0, h - 6.6, 18, 1.8, '#b5473c'),
  salon: (w, h) => r(0, 0, w, h, '#2f6a68') + p(Array.from({ length: 30 }, (_, i) => `M${(i % 10) * 9 + (Math.floor(i / 10) % 2) * 4.5} ${8 + Math.floor(i / 10) * 13}l1.6 2.4 -1.6 2.4 -1.6 -2.4z`).join(''), '#3b7b78') + floor(w, h, '#7a4a30', '#613820') + e(38, h - 3, 26, 1.8, '#b5473c')
    + r(28, h - 29, 26, 24, '#d9cdbd') + r(26, h - 31, 30, 3, '#efe6d6') + r(33, h - 22, 16, 17, '#2a1d22') + p(`M35 ${h - 5}Q35 ${h - 15} 39 ${h - 12}Q40 ${h - 20} 43 ${h - 13}Q47 ${h - 14} 47 ${h - 5}Z`, '#f28a2e', 'class="fl"') + p(`M38 ${h - 5}Q39 ${h - 11} 41 ${h - 9}Q44 ${h - 11} 44 ${h - 5}Z`, '#ffd561', 'class="fl"') + candle(29, h - 31) + candle(53, h - 31)
    + p(`M2 ${h - 5}v-12q0 -4 4 -4q4 0 4 4v4h9v-2q0 -3 2.6 -3q2.6 0 2.6 3v10z`, '#b5473c') + r(3, h - 5, 2, 2, '#3a2318') + r(20, h - 5, 2, 2, '#3a2318') + win(5, 13, 13, 18, '#d9a441'),
  library: (w, h) => { const B = ['#b5473c', '#e3b04b', '#f0e5cc', '#3d6a8d', '#7d6699', '#c77b4a', '#6f8142']; return r(0, 0, w, h, '#33584a') + [15, 27, 39].map((y) => shelf(2, y, 36, B) + shelf(60, y, 35, B.slice().reverse())).join('') + shelf(2, 51, 14, B) + floor(w, h, '#6b4028', '#54301e') + win(44, 10, 11, 17, '#a8443a') + l(`M73 4L83 ${h - 5}M78 4L89 ${h - 5}`, '#c99a5a', 1.5) + l('M74.4 14h5M76.6 25h5.4M78.7 36h5.6M80.8 47h6', '#c99a5a', 1.2)
    + p(`M5 ${h - 5}v-13q0 -5 5 -5q5 0 5 5v5h6v8z`, '#6f8142') + r(29, h - 17, 18, 2, '#8b5a3a') + r(37, h - 15, 2, 10, '#6b4028') + r(30.6, h - 18.4, 14.8, 1.6, '#f0e5cc') + [31.6, 34.6, 39.6, 43].map((x, i) => r(x, h - 21, 1.3, 2.8, i % 2 ? '#1d2238' : '#fff')).join(''); },
  music: (w, h) => r(0, 0, w, h, '#d48a7d') + l(Array.from({ length: 12 }, (_, i) => `M${i * 8 + 4} 0V${h - 5}`).join(''), '#dc998c', 2) + floor(w, h, '#8b5a3a', '#6f4329') + win(62, 9, 15, 20, '#8a3b46') + frame(48, 12, 8, 10, '#e9d6b0') + c(52, 16.4, 2, '#7d6699')
    + p(`M5 ${h - 30}Q24 ${h - 44} 41 ${h - 31}L41 ${h - 27}H5Z`, '#1e1f2b') + r(5, h - 27, 37, 7, '#2a2b3a') + r(34, h - 24, 10.5, 2.6, '#fbf5e4') + l(`M36 ${h - 24}v1.6M38 ${h - 24}v1.6M40 ${h - 24}v1.6M42 ${h - 24}v1.6`, '#1d2238', 0.8) + r(8, h - 20, 2.4, 15, '#1e1f2b') + r(37, h - 20, 2.4, 15, '#1e1f2b') + l(`M22 ${h - 29}L22 ${h - 42}`, '#1e1f2b', 1) + r(46, h - 13, 9, 2.4, '#8a3b46') + r(47, h - 10.6, 1.6, 5.6, '#1e1f2b') + r(52.4, h - 10.6, 1.6, 5.6, '#1e1f2b')
    + r(80, h - 17, 11, 12, '#6b4028') + p(`M85 ${h - 17}Q84 ${h - 25} 88 ${h - 27}Q95 ${h - 31} 93 ${h - 36}Q84 ${h - 37} 81 ${h - 28}Q82 ${h - 24} 85 ${h - 17}Z`, '#e0b33b'),
  study: (w, h) => r(0, 0, w, h, '#7b6796') + p(Array.from({ length: 36 }, (_, i) => `M${(i % 12) * 8.4 + 3} ${6 + Math.floor(i / 12) * 14}m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0`).join(''), '#8c79a7') + floor(w, h, '#6b4028', '#54301e') + frame(8, 9, 24, 16, '#e9d6b0') + p('M11 21q4 -8 8 -3q4 -7 10 1z', '#6f8142') + l('M12 14q8 3 16 -1', '#b5473c', 0.8, 'stroke-dasharray="1.6 1.6"') + win(42, 9, 13, 19, '#3f6b57')
    + r(60, h - 25, 34, 3, '#8b5a3a') + r(62, h - 22, 10, 17, '#6b4028') + r(83, h - 22, 10, 17, '#6b4028') + [0, 1, 2].map((i) => r(63.2, h - 20.6 + i * 5, 7.6, 3.8, '#8b5a3a') + c(67, h - 18.7 + i * 5, 0.6, '#e0b33b')).join('') + l(`M66 ${h - 25}V${h - 35}`, '#c99a4a', 1.2) + p(`M60.5 ${h - 34}L63 ${h - 41}H69L71.5 ${h - 34}Z`, '#5d9a72') + c(89, h - 32, 5, '#4f86a0') + p(`M86 ${h - 34}q3 -2 4 1q2 3 -1 4q-3 -1 -3 -5z`, '#8fb06a') + l(`M89 ${h - 27}v2`, '#c99a4a', 1.4),
  attic: (w, h) => p(`M0 ${h}L132 0L264 ${h}Z`, '#7d5d43') + l([14, 26, 38, 50].map((y) => `M${132 - y * 1.94} ${y}H${132 + y * 1.94}`).join(''), '#6a4d37', 1) + l(`M132 0V${h}M66 34V${h}M198 34V${h}`, '#5a3f2c', 2.6) + p(`M8 ${h - 4}H256L264 ${h}H0Z`, '#9a7350') + p('M152 11L176 23.4L172.6 30L148.8 17.6Z', '#1d3052') + l('M152 11L176 23.4L172.6 30L148.8 17.6Z', '#f0e5cc', 1.4) + c(160, 18, 0.8, '#fff') + c(168, 23, 0.8, '#fff')
    + p(`M212 ${h - 18}h30v14h-30z`, '#6b3f2a') + p(`M211 ${h - 18}q16 -8 32 0z`, '#7f4f33') + r(225, h - 17, 4, 5, '#e0b33b') + l(`M218 ${h - 20}v16M236 ${h - 20}v16`, '#e0b33b', 1) + r(24, h - 13, 13, 9, '#c79a62') + r(37, h - 11, 10, 7, '#b88850') + r(28, h - 20, 11, 7, '#d3a970') + l(`M54 ${h - 4}V${h - 31}M50 ${h - 4}H58M50.5 ${h - 27}q3.5 3 7 0`, '#3a2318', 1.4) + p(`M48.6 ${h - 30}h10.8M50.6 ${h - 30}v-5h6.8v5`, '#23232f', 'stroke="#23232f" stroke-width="1.6"') + l(`M132 0V11`, '#3a2318', 0.8),
  glass: (w, h) => p(`M0 ${h}V20Q4 0 28 0T${w} 20V${h}Z`, '#a9d3c6') + p(`M0 ${h}V20Q4 0 28 0T${w} 20V${h}Z`, '#1d3052', 'opacity=".25"') + r(0, h - 6, w, 6, '#8d7a62') + r(2, h - 17, 14, 11, '#a5623f') + r(1, h - 19, 16, 2.6, '#bb7a52') + p(`M9 ${h - 19}Q-1 ${h - 28} 3 ${h - 38}Q9 ${h - 32} 9 ${h - 22}Q9 ${h - 36} 15 ${h - 42}Q18 ${h - 30} 9 ${h - 19}Z`, '#4c7c4c') + p(`M9 ${h - 19}Q16 ${h - 25} 22 ${h - 24}Q18 ${h - 18} 9 ${h - 19}Z`, '#5f9458') + r(24, h - 14, 8, 8, '#2e3240') + p(`M25.6 ${h - 7}q1 -4 2.6 -2q1.6 -3 2.4 2z`, '#f28a2e', 'class="fl"') + l(`M28 ${h - 14}V9`, '#2e3240', 1.6) + r(39, h - 20, 12, 1.8, '#8b5a3a') + l(`M41 ${h - 18}L40 ${h - 6}M49 ${h - 18}L50 ${h - 6}`, '#8b5a3a', 1.2)
    + l(`M0 ${h}V20Q4 0 28 0T${w} 20V${h}M14 5V${h - 6}M28 0V9M42 5V${h - 24}M0 22H${w}`, '#eef6f2', 1.3),
  cellar: (w, h) => r(0, 0, w, h, '#5d6676') + l(Array.from({ length: 4 }, (_, i) => `M0 ${8 + i * 8}H${w}` + Array.from({ length: 9 }, (_, j) => `M${j * 14 + 4 + (i % 2) * 7} ${i * 8}v8`).join('')).join(''), '#525a69', 1) + r(0, h - 4, w, 4, '#474e5c') + l('M6 0L22 34M12 0L28 34', '#8b5a3a', 1.4) + l('M8 5h6M10.5 11h6M13.4 17h6M16.2 23h6M19 29h6', '#8b5a3a', 1.6)
    + r(96, 6, 28, h - 10, '#4a3022') + [0, 1, 2].map((j) => [0, 1, 2, 3].map((i) => c(100 + i * 6.6, 11.4 + j * 8.6, 2.5, '#2b1b14') + c(100 + i * 6.6, 11.4 + j * 8.6, 1.4, ['#5d8a72', '#8a3b46'][(i + j) % 2])).join('')).join('') + p(`M76 ${h - 4}q0 -10 8 -9q9 0 9 9z`, '#23232f') + c(82, h - 8, 1.6, '#3a3b4a') + c(87, h - 6.6, 1.8, '#3a3b4a')
    + r(32, 9, 15, h - 13, '#8a4b35', 'rx="4"') + r(35, h - 17, 9, 7, '#2a1d22', 'rx="1"') + p(`M36.4 ${h - 10.4}q1.4 -5 3.4 -2q2 -4 3 2z`, '#f28a2e', 'class="fl"') + c(39.6, 15, 2.6, '#f4ead6') + l('M39.6 15l1.4 -1.4', '#b5473c', 0.8) + l('M47 13H62V0', '#8a4b35', 3),
};
const bedroom = (w, h, tint, i) => r(0, 0, w, h, tint) + r(0, 0, w, h, '#fff', 'opacity=".34"') + r(0, h - 4, w, 4, '#8b5a3a') + win(w / 2 - 5, 7, 10, 11, tint) + r(3, h - 12, w * 0.52, 5, '#fbf5e4', 'rx="1.5"') + r(3, h - 9.4, w * 0.52, 5.6, tint, 'rx="1"') + r(2, h - 17, 2, 13, '#6b4028') + e(7, h - 12.6, 3, 1.8, '#fff') + (i % 2 ? frame(w - 10, 11, 6.4, 7, '#e9d6b0') : l(`M${w - 6} ${h - 4}V${h - 16}`, '#6b4028', 1.2) + p(`M${w - 9.6} ${h - 16}l1.6 -4.6h4l1.6 4.6z`, '#f4d98a'));

// the thing that went missing, drawn about its own middle
export const PROP = {
  star: () => p('M0 -5L1.5 -1.7L5 -1.5L2.3 0.8L3.2 4.3L0 2.4L-3.2 4.3L-2.3 0.8L-5 -1.5L-1.5 -1.7Z', '#ffd94f', 'stroke="#fff6cf" stroke-width=".6"'),
  portrait: () => r(-4, -5, 8, 10, '#d9a441') + r(-2.8, -3.8, 5.6, 7.6, '#3d5866') + c(0, -1, 1.5, '#f0c3a0') + p('M-2.4 3.8Q0 -0.6 2.4 3.8Z', '#a32c4b'),
  cup: () => p('M-3.4 -4H3.4Q3.2 1 0 1.4T-3.4 -4Z', '#e4e9ee') + r(-0.6, 1, 1.2, 2, '#c3cbd3') + r(-2.4, 2.8, 4.8, 1.2, '#e4e9ee') + l('M-3.4 -3Q-5.4 -2.6 -3 0M3.4 -3Q5.4 -2.6 3 0', '#e4e9ee', 0.8),
  swan: () => p('M-4.4 2.6Q-4 -1.6 0.4 -0.6Q1.8 -3 0.8 -4.6Q1 -6.4 3 -5.4L4.6 -4.6L2.8 -4Q4 -0.6 3.4 2.6Z', '#fff', 'stroke="#d6e0ea" stroke-width=".5"'),
  barometer: () => p('M-1.4 -6h2.8l0.6 5a3.6 3.6 0 1 1 -4 0z', '#8b5a3a') + c(0, 1.8, 2.6, '#fbf5e4') + l('M0 1.8L1.4 0.4', '#b5473c', 0.8),
  score: () => r(-4, -4.6, 8, 9, '#fffaf0', 'stroke="#d8ccb2" stroke-width=".5"') + l('M-3 -2.6H3M-3 -0.6H3M-3 1.4H3M-3 3.2H3', '#8a8478', 0.5) + c(-1.4, -1, 0.8, '#1d2238') + c(1.2, 1, 0.8, '#1d2238'),
  bishop: () => p('M-2.6 5H2.6L1.6 3Q0.8 1 1.6 -1.2Q1.8 -3.4 0 -5Q-1.8 -3.4 -1.6 -1.2Q-0.8 1 -1.6 3Z', '#fff', 'stroke="#c9c2b2" stroke-width=".6"') + c(0, -5.6, 0.9, '#fff'),
  orchid: () => p('M-2.6 5.4L-2 1.8H2L2.6 5.4Z', '#c77b4a') + l('M0 1.8Q-1 -2 1 -4', '#4c7c4c', 0.9) + [0, 72, 144, 216, 288].map((a) => `<ellipse cx="1" cy="-6.6" rx="1.4" ry="2.5" fill="#2b1f3a" transform="rotate(${a} 1 -4.6)"/>`).join('') + c(1, -4.6, 0.9, '#ffd94f'),
  wine: () => p('M-1.8 5V-1Q-1.8 -2.4 -0.8 -3V-6H0.8V-3Q1.8 -2.4 1.8 -1V5Z', '#2c4a36') + r(-1.8, 0, 3.6, 3, '#f4ead6') + r(-0.9, -6.4, 1.8, 1.6, '#a32c4b'),
  album: () => r(-4.6, -3.4, 9.2, 7, '#7f2f2a', 'rx=".8"') + r(-3, -2, 6, 3.4, '#e0b33b') + r(-2.4, -1.4, 4.8, 2.2, '#7f2f2a'),
  recipes: () => r(-3, -4, 6, 8, '#3f8a8c', 'rx=".6"') + r(-1.8, -2.6, 3.6, 2, '#f4ead6') + l('M1.4 4V5.6', '#b5473c', 0.9),
  telescope: () => l('M-1 0L-3.6 6M0 0V6M1 0L3.6 6', '#6b4028', 0.9) + `<g transform="rotate(-28)">${r(-5, -1.6, 7, 3, '#e0b33b')}${r(1.6, -2.2, 4, 4.2, '#c9962e')}</g>`,
};
export const PLACE = { star: [310, 219], portrait: [280, 224], cup: [166.5, 243], swan: [134, 249.4], barometer: [204, 219], score: [146, 170], bishop: [64.4, 180], orchid: [368, 247], wine: [138, 300], album: [296, 175], recipes: [70, 219], telescope: [200, 84] };
const HIDDEN = { attic: [267, 76], library: [44, 175], music: [150, 169], study: [289, 188], kitchen: [97, 249], dining: [162, 240], hall: [199, 262], salon: [258, 258], glass: [332, 250], cellar: [109, 306] };
export const hidingPlace = (x) => HIDDEN[x];

// ---------------------------------------------------------------- putting it up
export function house(N, tag = 'h') {
  const n = N.cast.length, beds = N.cast.map((id, i) => bedBox(i, n));
  const wood = '#2b2036', christmas = N.eve.id === 'christmas';
  const room = (id, b, inner) => `<g class="room" data-room="${id}">${g(b[0], b[1], inner)}</g>`;
  const dark = (id, b) => (id === 'attic' ? `<path class="dark" data-dark="${id}" d="M40 92L172 24L304 92Z"/>` : id === 'glass' ? `<path class="dark" data-dark="${id}" d="M323 272V232Q327 212 351 212T379 232V272Z"/>` : `<rect class="dark" data-dark="${id}" x="${b[0]}" y="${b[1]}" width="${b[2]}" height="${b[3]}"/>`);
  const all = Object.keys(BOX);
  const tree = g(310, 272, p('M0 -50L-5 -38H-3L-7.6 -26H-5L-10 -11H10L5 -26H7.6L3 -38H5Z', '#2f5b3f') + r(-1.4, -11, 2.8, 6, '#6b4028') + [[-2, -36, '#ffd94f'], [2.6, -30, '#e0655a'], [-4, -24, '#fff'], [1, -21, '#ffd94f'], [5, -15, '#e0655a'], [-6, -14, '#8fc7e8'], [-1, -14, '#e0655a'], [0, -42, '#e0655a']].map(([x, y, f]) => c(x, y, 1.1, f, 'class="tw"')).join(''));
  const pine = (x, y, s, f, sn) => `<g transform="translate(${x} ${y}) scale(${s})">${p('M0 -44L-9 -28H-5L-13 -12H-7L-16 4H16L7 -12H13L5 -28H9Z', f)}${p('M0 -44L-5 -35Q0 -38 5 -35ZM-9 -28Q-4 -24 0 -27T9 -28L6 -33Q0 -30 -6 -33ZM-13 -12Q-6 -8 0 -11T13 -12L9 -20Q0 -15 -9 -20Z', sn)}</g>`;
  return `<svg class="house" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="group" aria-label="The house, cut open">
<defs><radialGradient id="${tag}gl" cx=".5" cy=".42" r=".62"><stop offset="0" stop-color="#ffe9a8" stop-opacity=".5"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient></defs>
${pine(8, 270, 0.9, '#1b3350', '#8fa9c4')}${pine(386, 262, 1.15, '#1b3350', '#8fa9c4')}
<path d="M0 262Q30 252 70 268T190 272T330 270Q370 252 390 262V${H}H0Z" fill="#e9f0f6"/><path d="M0 300Q60 286 150 304T390 292V${H}H0Z" fill="#dfe9f2"/>
${r(20, 94, 304, 180, wood)}${p('M8 98L172 12L336 98L330 104L172 21L14 104Z', '#39405f')}${p('M172 18L36 93H308Z', wood)}
${r(236, 24, 15, 34, '#7f4f45')}${r(234, 22, 19, 4, '#5c3a38')}${p('M233 22Q243 14 254 22Z', '#f4f8fb')}
<g class="smoke">${c(243, 12, 4, '#fff', 'opacity=".2"')}${c(248, 3, 6, '#fff', 'opacity=".13"')}</g>
${p('M4 97Q8 90 20 88L172 8L324 88Q336 90 340 97Q336 104 330 100Q322 108 314 97L172 22L30 97Q22 108 14 100Q8 104 4 97Z', '#f4f8fb')}
${r(20, 274, 136, 46, '#3b3f4f')}
${all.map((id) => room(id, BOX[id], DRAW[id](BOX[id][2], BOX[id][3]) )).join('')}
${christmas ? `<g class="room" data-room="salon">${tree}</g>` : ''}
${beds.map((b, i) => room('bed:' + N.cast[i], b, bedroom(b[2] - 2.4, b[3], COAT[N.cast[i]], i))).join('')}
<g class="prop" data-prop="1"></g>
${all.map((id) => dark(id, BOX[id])).join('')}${beds.map((b, i) => dark('bed:' + N.cast[i], [b[0], b[1], b[2] - 2.4, b[3]])).join('')}
${all.map((id) => dark(id, BOX[id]).replace('class="dark" data-dark', `fill="url(#${tag}gl)" class="glow" data-glow`)).join('')}
<g class="dolls"></g>
${p('M326 224Q333 210 351 209.6T376 224', 'none', 'stroke="#f4f8fb" stroke-width="3.4" stroke-linecap="round"')}${p('M156 274Q230 266 390 276V284Q250 274 156 282Z', '#f4f8fb')}${p('M0 274Q12 268 20 274V280H0Z', '#f4f8fb')}
<g class="outlines">${all.map((id) => `<rect class="hit" data-hit="${id}" x="${BOX[id][0]}" y="${BOX[id][1]}" width="${BOX[id][2]}" height="${BOX[id][3]}"/>`).join('')}${beds.map((b, i) => `<rect class="hit" data-hit="bed:${N.cast[i]}" x="${b[0]}" y="${b[1]}" width="${b[2]}" height="${b[3]}"/>`).join('')}</g>
</svg>`;
}
// where the nth of m people stands
export function spot(N, room, who, i, m) {
  if (room === 'bed') { const b = bedBox(N.cast.indexOf(who), N.cast.length); return [b[0] + b[2] * 0.72, b[1] + b[3] - 2.4, 0.46]; }
  if (room.startsWith('bed:')) { const b = bedBox(N.cast.indexOf(room.slice(4)), N.cast.length); return [b[0] + b[2] * (0.3 + 0.4 * i), b[1] + b[3] - 2.4, 0.46]; }
  const b = BOX[room], a = b[4], z = b[5], x = b[0] + (m < 2 ? (a + z) / 2 : a + ((z - a) * (i + 0.5)) / m), y = b[1] + b[3] - (room === 'attic' ? 1.6 : 2.4);
  return [x, y, room === 'cellar' ? 0.5 : 0.62];
}
export const figure = (id) => doll(id);
