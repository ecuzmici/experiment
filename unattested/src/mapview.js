// The map itself: one canvas, redrawn when something moves.
import { G, SIZE } from './land.js';
import { at, lexDist } from './history.js';
import { nameOf, plain, ipa } from './phon.js';
import { SLICE, TICKS } from './world.js';

const INK = '#1b2436', SEA = '#dfe9ec', SEALINE = '#a9c3cc', PAPER = '#f4f6f3', WATER = '#4d86a5', MAG = '#c8186c';
const SANS = '"Fira Sans Condensed", "Arial Narrow", sans-serif', SERIF = '"Brygada 1918", Georgia, serif';
const css = (c) => `rgb(${c[0]},${c[1]},${c[2]})`;

export class MapView {
  constructor(canvas, opts = {}) {
    this.c = canvas; this.x = canvas.getContext('2d'); this.o = opts;
    this.k = 1; this.tx = 0; this.ty = 0; this.t = TICKS; this.mode = 'langs'; this.concept = null; this.sel = -1; this.law = null; this.pad = { t: 0, r: 0, b: 0, l: 0 };
    this.dirty = false; this.bind(); this.resize();
    new ResizeObserver(() => { const w = this.w, h = this.h; this.resize(); if ((w !== this.w || h !== this.h) && this.S) { this.fit(); } }).observe(canvas);
  }
  resize() {
    const r = this.c.getBoundingClientRect(), d = Math.min(2.5, window.devicePixelRatio || 1);
    if (!r.width) return;
    this.w = r.width; this.h = r.height; this.d = d;
    if (this.c.width !== Math.round(r.width * d) || this.c.height !== Math.round(r.height * d)) { this.c.width = Math.round(r.width * d); this.c.height = Math.round(r.height * d); }
    this.draw();
  }
  setShapes(S, land) { this.S = S; this.land = land; this.W = null; this.fit(); }
  setWorld(W) { this.W = W; this.draw(); }
  fit(animate) {
    const [x0, y0, x1, y1] = this.S.box, p = this.pad, m = Math.min(this.w, this.h) * 0.035;
    const aw = this.w - p.l - p.r - 2 * m, ah = this.h - p.t - p.b - 2 * m;
    const k = Math.min(aw / (x1 - x0), ah / (y1 - y0));
    this.k0 = k;
    this.go(k, p.l + m + (aw - k * (x1 - x0)) / 2 - k * x0, p.t + m + (ah - k * (y1 - y0)) / 2 - k * y0, animate);
  }
  go(k, tx, ty, animate) {
    cancelAnimationFrame(this.anim);
    if (!animate || matchMedia('(prefers-reduced-motion: reduce)').matches) { this.k = k; this.tx = tx; this.ty = ty; this.draw(); return; }
    const a = [this.k, this.tx, this.ty], t0 = performance.now();
    const step = (now) => { let f = Math.min(1, (now - t0) / 420); f = 1 - (1 - f) ** 3; this.k = a[0] + (k - a[0]) * f; this.tx = a[1] + (tx - a[1]) * f; this.ty = a[2] + (ty - a[2]) * f; this.draw(); if (f < 1) this.anim = requestAnimationFrame(step); };
    this.anim = requestAnimationFrame(step);
  }
  // bring a place into the part of the map that is not covered
  reveal(i, zoom) {
    const s = this.land.sites[i], p = this.pad, k = Math.max(this.k, this.k0 * (zoom || 1.9));
    const cx = p.l + (this.w - p.l - p.r) / 2, cy = p.t + (this.h - p.t - p.b) / 2;
    this.go(k, cx - s.x * k, cy - s.y * k, true);
  }
  draw() { if (this.dirty) return; this.dirty = true; requestAnimationFrame(() => { this.dirty = false; this.paint(); }); }

  paint() {
    const { x: g, S, d, k, tx, ty } = this; if (!S) return;
    const W = this.W, t = this.t;
    g.setTransform(d, 0, 0, d, 0, 0); g.fillStyle = SEA; g.fillRect(0, 0, this.w, this.h);
    g.setTransform(d * k, 0, 0, d * k, d * tx, d * ty);
    const px = 1 / k, thin = Math.pow(Math.min(1, this.k0 / k), 0.6);
    g.lineJoin = 'round'; g.lineCap = 'round';
    // sea lines hugging the coast
    for (const [w, c] of [[17, SEALINE], [15.9, SEA], [11, SEALINE], [9.8, SEA], [6, SEALINE], [4.7, SEA]]) { g.strokeStyle = c; g.lineWidth = w * Math.max(px, 0.55); g.stroke(S.coast); }
    g.fillStyle = PAPER;
    for (const c of S.cells) g.fill(c.path);
    g.fillStyle = '#e4e7e4'; g.fill(S.wild);
    const st = W ? W.V.map((v) => at(v, t)) : null;
    if (st) S.cells.forEach((c, i) => {
      const s = st[i]; if (!s) return;
      const col = this.tint ? this.tint(i, s) : css(s.rgb);
      g.fillStyle = col; g.fill(c.path); g.strokeStyle = col; g.lineWidth = 0.9; g.stroke(c.path);
    });
    // relief
    g.strokeStyle = INK; g.lineCap = 'butt';
    [0.2, 0.34, 0.5].forEach((a, i) => { g.globalAlpha = a; g.lineWidth = (0.62 + 0.14 * i) * thin; g.stroke(S.hach[i]); });
    g.globalAlpha = 1; g.lineCap = 'round';
    // rivers
    g.strokeStyle = WATER;
    for (const r of S.rivers) for (const p of r.parts) { g.lineWidth = Math.max(p.w * thin, 0.7 * px); g.stroke(p.path); }
    // borders: the thicker the line, the more words change when you step over it
    if (st) {
      const cen = this.census(t);
      g.strokeStyle = INK;
      for (const b of S.borders) {
        const A = st[b.a], B = st[b.b]; if (!A || !B) continue;
        const dd = lexDist(A.lex, B.lex); if (dd < 0.015) continue;
        const lang = cen && cen.of[b.a] !== cen.of[b.b];
        g.globalAlpha = Math.min(1, 0.16 + dd * 1.35); g.lineWidth = Math.max((0.35 + dd * 4.2 * (lang ? 1.05 : 0.7)) * thin, 0.35 * px);
        g.stroke(b.path);
      }
      g.globalAlpha = 1;
      if (this.law) this.overprint(g, px, t);
    }
    g.strokeStyle = INK; g.lineWidth = Math.max(0.9, 1.1 * px); g.stroke(S.coast);
    if (this.sel >= 0) { g.strokeStyle = MAG; g.lineWidth = Math.max(1.2, 2.4 * px); g.stroke(S.cells[this.sel].path); }
    if (this.road) {
      const { r, k: at_ } = this.road, P = r.map((i) => this.land.sites[i]);
      const draw = (n, w, c) => { g.strokeStyle = c; g.lineWidth = w * px; g.beginPath(); P.slice(0, n).forEach((s, i) => (i ? g.lineTo(s.x, s.y) : g.moveTo(s.x, s.y))); g.stroke(); };
      draw(P.length, 6.5, '#fff'); g.setLineDash([1.5 * px, 7 * px]); draw(P.length, 3.2, INK); g.setLineDash([]);
      if (at_ > 0) { draw(at_ + 1, 4, MAG); }
      for (const [i, s] of P.entries()) { g.beginPath(); g.arc(s.x, s.y, (i <= at_ ? 4.6 : 3.6) * px, 0, 7); g.fillStyle = i <= at_ ? MAG : INK; g.fill(); }
    }
    if (this.marks) for (const i of this.marks) { g.strokeStyle = INK; g.lineWidth = Math.max(1, 1.8 * px); g.stroke(S.cells[i].path); }
    g.setTransform(d, 0, 0, d, 0, 0);
    if (st) this.labels(g, st, t); 
  }
  census(t) { const W = this.W; if (!W) return null; return W.census.get(Math.round(t / SLICE) * SLICE) || W.census.get(TICKS); }

  overprint(g, px, t) {
    const e = this.law, S = this.S;
    if (!this.hatch || this.hatchD !== this.d) {
      const n = 7 * this.d, c = document.createElement('canvas'); c.width = c.height = n; const q = c.getContext('2d'); q.strokeStyle = MAG; q.lineWidth = 1.5 * this.d;
      q.beginPath(); q.moveTo(-1, n + 1); q.lineTo(n + 1, -1); q.moveTo(-n / 2, n / 2); q.lineTo(n / 2, -n / 2); q.moveTo(n / 2, n * 1.5); q.lineTo(n * 1.5, n / 2); q.stroke();
      this.hatch = g.createPattern(c, 'repeat'); this.hatchD = this.d;
    }
    const all = new Path2D(); let any = false;
    this.W.V.forEach((v, i) => { const s = at(v, t); if (s && s.laws.includes(e)) { all.addPath(S.cells[i].path); any = true; } });
    if (!any) return;
    g.save(); g.clip(all); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 0.85; g.fillStyle = this.hatch; g.fillRect(0, 0, this.c.width, this.c.height); g.restore();
    const s = this.land.sites[e.v];
    g.fillStyle = MAG; g.beginPath(); g.arc(s.x, s.y, Math.max(3.4, 5 * px), 0, 7); g.fill();
  }

  labels(g, st, t) {
    const { land, k, tx, ty, W } = this, sites = land.sites, boxes = [];
    const X = (s) => s.x * k + tx, Y = (s) => s.y * k + ty;
    const free = (b, m = 2) => { if (b[2] < 0 || b[3] < 0 || b[0] > this.w || b[1] > this.h) return false; for (const q of boxes) if (b[0] < q[2] + m && b[2] > q[0] - m && b[1] < q[3] + m && b[3] > q[1] - m) return false; return true; };
    const halo = (txt, x, y, col = INK, w = 3.4, ha = 'rgba(246,248,245,.86)') => { g.lineJoin = 'round'; g.strokeStyle = ha; g.lineWidth = w; g.strokeText(txt, x, y); g.fillStyle = col; g.fillText(txt, x, y); };
    g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    const z = k / this.k0;
    const dot = (i, r) => { const s = sites[i]; g.beginPath(); g.arc(X(s), Y(s), r, 0, 7); g.fillStyle = INK; g.fill(); g.lineWidth = 1.2; g.strokeStyle = '#fff'; g.stroke(); };
    const place = (i, big) => {
      if (!st[i]) return; const s = sites[i], nm = nameOf(st[i].name.w), f = big ? 14 : 12;
      g.font = `${big ? 600 : 500} ${f}px ${SANS}`; const w = g.measureText(nm).width, x = X(s), y = Y(s);
      for (const [dx, dy, al] of [[0, -6, 0], [0, f + 5, 0], [w / 2 + 6, f * 0.35, 0], [-w / 2 - 6, f * 0.35, 0]]) { const b = [x + dx - w / 2, y + dy - f * 0.8, x + dx + w / 2, y + dy + f * 0.22]; if (free(b)) { boxes.push(b, [x - 3, y - 3, x + 3, y + 3]); dot(i, big ? 3.2 : 2.3); halo(nm, x + dx, y + dy, big ? MAG : INK); return true; } }
      return false;
    };
    if (this.road) {
      const { r, k: n, word } = this.road, s = sites[r[Math.max(0, n)]];
      if (n >= 0) { const f = 27; g.font = `italic 700 ${f}px ${SERIF}`; const w = g.measureText(word).width, x = Math.max(w / 2 + 10, Math.min(this.w - w / 2 - 10, X(s))), y = Y(s) - 17; g.fillStyle = MAG; g.fillRect(x - w / 2 - 9, y - f * 0.86, w + 18, f * 1.22); g.fillStyle = '#fff'; g.fillText(word, x, y); boxes.push([x - w / 2 - 9, y - f, x + w / 2 + 9, y + 9]); }
      for (const i of r) boxes.push([X(sites[i]) - 4, Y(sites[i]) - 4, X(sites[i]) + 4, Y(sites[i]) + 4]);
    }
    if (this.sel >= 0 && st[this.sel]) place(this.sel, true);
    if (this.marks) { this.marks.forEach((i, n) => { const s = sites[i], x = X(s), y = Y(s); g.beginPath(); g.arc(x, y, 11, 0, 7); g.fillStyle = INK; g.fill(); g.font = `600 13px ${SANS}`; g.fillStyle = '#fff'; g.fillText(String(n + 1), x, y + 4.5); boxes.push([x - 11, y - 11, x + 11, y + 11]); }); return; }

    if (this.mode === 'word' && this.concept !== null) {
      // the linguistic atlas: every place says its own word
      const order = sites.map((s, i) => i).filter((i) => st[i] && i !== this.sel).sort((a, b) => sites[b].size - sites[a].size);
      if (this.sel >= 0 && st[this.sel]) order.unshift(this.sel);
      const f = Math.min(19, 13.5 + 2.2 * (z - 1));
      g.font = `italic 600 ${f}px ${SERIF}`;
      for (const i of order) {
        const n = st[i].lex[this.concept], s = sites[i], txt = n ? (this.phonetic ? ipa(n.w) : plain(n.w)) : '–', x = X(s), y = Y(s) + f * 0.32;
        const w = g.measureText(txt).width, b = [x - w / 2, y - f * 0.72, x + w / 2, y + f * 0.2];
        if (!free(b, i === this.sel ? 0 : 1)) continue; boxes.push(b); halo(txt, x, y, i === this.sel ? MAG : INK, 3.2, 'rgba(250,251,249,.72)');
      }
      return;
    }
    if (this.law) { place(this.law.v, true); }
    // language names, set wide across their country
    const cen = this.census(t);
    if (cen && !this.quiet) for (const l of cen.langs) {
      const m = l.m.filter((i) => st[i]); if (!m.length) continue;
      if (m.length < 3 && z < 1.7) continue;
      let cx = 0, cy = 0, n = 0; for (const i of m) { cx += X(sites[i]); cy += Y(sites[i]); n++; } cx /= n; cy /= n;
      // settle on the member nearest the middle, so the name never floats in the sea
      let best = m[0], bd = 1e9; for (const i of m) { const q = Math.hypot(X(sites[i]) - cx, Y(sites[i]) - cy); if (q < bd) { bd = q; best = i; } }
      const x0 = X(sites[best]) * 0.6 + cx * 0.4, y0 = Y(sites[best]) * 0.6 + cy * 0.4;
      const f = Math.max(12.5, Math.min(26, (8.5 + 2.1 * Math.sqrt(m.length)) * Math.min(1.5, Math.max(0.94, this.k0 / 0.55)) * Math.min(1.35, 0.85 + 0.15 * z)));
      g.font = `600 ${f}px ${SANS}`; if ('letterSpacing' in g) g.letterSpacing = f * 0.09 + 'px';
      const w = g.measureText(l.name).width;
      for (const [dx, dy] of [[0, 0], [0, -f], [0, f], [0, -2 * f], [0, 2 * f], [w * 0.3, 0], [-w * 0.3, 0]]) { const x = Math.max(w / 2 + 3, Math.min(this.w - w / 2 - 3, x0 + dx)), y = y0 + dy, b = [x - w / 2, y - f * 0.55, x + w / 2, y + f * 0.45]; if (free(b, 3)) { boxes.push(b); halo(l.name, x, y + f * 0.33, INK, 4.5, 'rgba(248,250,247,.62)'); break; } }
      if ('letterSpacing' in g) g.letterSpacing = '0px';
    }
    if ((z > 1.55 || this.places) && !this.road) {
      const order = sites.map((s, i) => i).filter((i) => st[i]).sort((a, b) => sites[b].size - sites[a].size), max = z > 3.2 ? 999 : Math.round(24 * z * z);
      let c = 0; for (const i of order) { if (c > max) break; if (i !== this.sel && place(i, false)) c++; }
      if (z > 1.9) this.riverNames(g, st, free, boxes, halo);
    }
  }
  riverNames(g, st, free, boxes, halo) {
    const { k, tx, ty } = this;
    g.font = `italic 500 13px ${SERIF}`;
    for (const r of this.S.rivers) {
      if (!r.r.named) continue; const mid = Math.floor(r.P.length * 0.35), a = r.P[mid], b = r.P[Math.min(r.P.length - 1, mid + 8)];
      const o = r.r.towns.find((i) => st[i] && st[i].rivers[r.r.id]); if (o === undefined) continue;
      const nm = nameOf(st[o].rivers[r.r.id].w), x = a[0] * k + tx, y = a[1] * k + ty; let an = Math.atan2(b[1] - a[1], b[0] - a[0]); if (an > Math.PI / 2) an -= Math.PI; if (an < -Math.PI / 2) an += Math.PI;
      const w = g.measureText(nm).width, bx = [x - w / 2, y - 10, x + w / 2, y + 8]; if (!free(bx)) continue; boxes.push(bx);
      g.save(); g.translate(x, y); g.rotate(an); halo(nm, 0, -4, '#2d6486', 3); g.restore();
    }
  }

  // ---- fingers and mice
  hit(px, py) {
    const X = (px - this.tx) / this.k, Y = (py - this.ty) / this.k, U = SIZE / G, i = Math.floor(X / U), j = Math.floor(Y / U);
    if (i < 0 || j < 0 || i >= G || j >= G) return -1;
    let o = this.land.owner[j * G + i];
    if (o < 0) { let bd = (16 / this.k) ** 2; for (const s of this.land.sites) { const q = (s.x - X) ** 2 + (s.y - Y) ** 2; if (q < bd) { bd = q; o = s.i; } } }
    return o;
  }
  zoomAt(px, py, f) { const k = Math.max(this.k0 * 0.8, Math.min(this.k0 * 9, this.k * f)), q = k / this.k; this.tx = px - (px - this.tx) * q; this.ty = py - (py - this.ty) * q; this.k = k; this.clamp(); this.draw(); }
  clamp() { const [x0, y0, x1, y1] = this.S.box, m = 70; this.tx = Math.min(this.w - m - x0 * this.k, Math.max(m - x1 * this.k, this.tx)); this.ty = Math.min(this.h - m - y0 * this.k, Math.max(m - y1 * this.k, this.ty)); }
  bind() {
    const c = this.c, P = new Map(); let moved = 0, start = 0;
    const pos = (e) => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    c.style.touchAction = 'none';
    c.addEventListener('pointerdown', (e) => { if (!this.S) return; cancelAnimationFrame(this.anim); c.setPointerCapture(e.pointerId); P.set(e.pointerId, pos(e)); if (P.size === 1) { moved = 0; start = performance.now(); } else moved = 99; if (this.o.touch) this.o.touch(); });
    c.addEventListener('pointermove', (e) => {
      if (!P.has(e.pointerId)) { if (e.pointerType === 'mouse' && this.o.hover && this.S) this.o.hover(this.hit(...pos(e)), pos(e)); return; }
      const p = pos(e), q = P.get(e.pointerId);
      if (P.size === 1) { const dx = p[0] - q[0], dy = p[1] - q[1]; moved += Math.abs(dx) + Math.abs(dy); if (moved > 6) { this.tx += dx; this.ty += dy; this.clamp(); this.draw(); } }
      else { const o = [...P.entries()].find(([id]) => id !== e.pointerId)[1]; const a = Math.hypot(q[0] - o[0], q[1] - o[1]), b = Math.hypot(p[0] - o[0], p[1] - o[1]); const mx = (p[0] + o[0]) / 2, my = (p[1] + o[1]) / 2; this.tx += (p[0] - q[0]) / 2; this.ty += (p[1] - q[1]) / 2; if (a > 8) this.zoomAt(mx, my, b / a); }
      P.set(e.pointerId, p);
    });
    const up = (e) => { if (!P.has(e.pointerId)) return; const p = pos(e); P.delete(e.pointerId); if (P.size === 0 && moved <= 6 && performance.now() - start < 600 && e.type === 'pointerup') { const i = this.hit(p[0], p[1]); if (this.o.tap) this.o.tap(i, p); } };
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    c.addEventListener('wheel', (e) => { if (!this.S) return; e.preventDefault(); const p = pos(e); this.zoomAt(p[0], p[1], Math.exp(-e.deltaY * (e.ctrlKey ? 0.012 : 0.0016))); }, { passive: false });
    c.addEventListener('dblclick', (e) => { const p = pos(e); this.zoomAt(p[0], p[1], 1.8); });
    c.addEventListener('pointerleave', () => this.o.hover && this.o.hover(-1));
  }
}
