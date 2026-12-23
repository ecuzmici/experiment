// Turns the grid of territories into smooth shared outlines.
import { G, SIZE } from './land.js';
const U = SIZE / G, K = G + 1;

export function shapes(land) {
  const L = new Int16Array(G * G);
  for (let i = 0; i < L.length; i++) L[i] = land.land[i] ? (land.owner[i] >= 0 ? land.owner[i] : -1) : -2;
  const lab = (x, y) => (x < 0 || y < 0 || x >= G || y >= G ? -2 : L[y * G + x]);
  // boundary half-edges between lattice corners: right side label r, left side label l
  const adj = new Map(); // corner -> list of [other corner, edge id]
  const E = [];
  const addE = (a, b, l, r) => { const id = E.length; E.push({ a, b, l, r, used: false }); (adj.get(a) || adj.set(a, []).get(a)).push(id); (adj.get(b) || adj.set(b, []).get(b)).push(id); };
  for (let y = 0; y <= G; y++) for (let x = 0; x <= G; x++) {
    if (x < G) { const up = lab(x, y - 1), dn = lab(x, y); if (up !== dn) addE(y * K + x, y * K + x + 1, up, dn); } // heading east: left is up (screen), right is down
    if (y < G) { const lf = lab(x - 1, y), rt = lab(x, y); if (lf !== rt) addE(y * K + x, (y + 1) * K + x, rt, lf); } // heading south: left is east
  }
  const isNode = (c) => adj.get(c).length !== 2;
  const chains = [];
  const walk = (start, eid) => {
    const pts = [start]; let e = E[eid], c = start, l, r;
    const fwd = e.a === c; l = fwd ? e.l : e.r; r = fwd ? e.r : e.l;
    for (;;) {
      e.used = true; c = e.a === c ? e.b : e.a; pts.push(c);
      if (c === start || isNode(c)) break;
      const [p, q] = adj.get(c); const n = E[p].used ? q : p; if (E[n].used) break; e = E[n];
    }
    chains.push({ l, r, pts, closed: pts[0] === pts[pts.length - 1] && !isNode(start) });
  };
  for (const c of adj.keys()) if (isNode(c)) for (const id of adj.get(c)) if (!E[id].used) walk(c, id);
  for (let i = 0; i < E.length; i++) if (!E[i].used) walk(E[i].a, i);

  for (const ch of chains) {
    let P = ch.pts.map((c) => [(c % K) * U, Math.floor(c / K) * U]);
    const n0 = P.length;
    for (let pass = 0; pass < 3; pass++) {
      const Q = P.map((p) => p.slice());
      for (let i = 0; i < P.length; i++) {
        let a = P[i - 1], b = P[i + 1];
        if (i === 0 || i === P.length - 1) { if (!ch.closed) continue; a = P[P.length - 2]; b = P[1]; }
        Q[i][0] = 0.5 * P[i][0] + 0.25 * (a[0] + b[0]); Q[i][1] = 0.5 * P[i][1] + 0.25 * (a[1] + b[1]);
      }
      P = Q;
    }
    // thin: keep every other point on long runs
    if (n0 > 8) P = P.filter((_, i) => i === 0 || i === P.length - 1 || i % 2 === 0);
    ch.P = P;
  }
  // assemble rings per label
  const by = new Map();
  chains.forEach((ch, i) => { for (const [lb, rev] of [[ch.l, true], [ch.r, false]]) { if (!by.has(lb)) by.set(lb, []); by.get(lb).push({ i, rev }); } });
  const rings = (lb) => {
    const list = by.get(lb) || [], startAt = new Map(), out = [];
    const ends = (h) => { const p = chains[h.i].pts; return h.rev ? [p[p.length - 1], p[0]] : [p[0], p[p.length - 1]]; };
    for (const h of list) { h.done = false; const s = ends(h)[0]; (startAt.get(s) || startAt.set(s, []).get(s)).push(h); }
    for (const h0 of list) {
      if (h0.done) continue;
      const ring = []; let h = h0; const s0 = ends(h0)[0];
      for (;;) {
        h.done = true; const P = chains[h.i].P, Q = h.rev ? P.slice().reverse() : P;
        for (let k = ring.length ? 1 : 0; k < Q.length; k++) ring.push(Q[k]);
        const e = ends(h)[1]; if (e === s0) break;
        const n = (startAt.get(e) || []).find((q) => !q.done); if (!n) break; h = n;
      }
      out.push(ring);
    }
    return out;
  };
  const path = (rs) => { const p = new Path2D(); for (const r of rs) { r.forEach((q, i) => (i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1]))); p.closePath(); } return p; };
  const line = (P) => { const p = new Path2D(); P.forEach((q, i) => (i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1]))); return p; };
  const cells = land.sites.map((s) => { const r = rings(s.i); return { rings: r, path: path(r) }; });
  const wild = path(rings(-1));
  const coast = new Path2D();
  const borders = new Map();
  for (const ch of chains) {
    if (ch.l === -2 || ch.r === -2) { coast.addPath(line(ch.P)); continue; }
    if (ch.l < 0 || ch.r < 0) continue;
    const a = Math.min(ch.l, ch.r), b = Math.max(ch.l, ch.r), k = a * 1000 + b;
    if (!borders.has(k)) borders.set(k, { a, b, path: new Path2D() });
    borders.get(k).path.addPath(line(ch.P));
  }
  // the whole land as one closed shape, for the sea lines and clipping
  const seaRings = rings(-2);
  const landPath = path(seaRings); // even-odd with the sheet edge
  // rivers
  const cx = (c) => [(c % G + 0.5) * U, (Math.floor(c / G) + 0.5) * U];
  const rivers = land.rivers.map((r) => {
    const cellsR = [r.into, ...r.cells].filter((c) => c >= 0);
    let P = cellsR.map(cx);
    for (let pass = 0; pass < 3; pass++) P = P.map((p, i) => (i === 0 || i === P.length - 1 ? p : [0.5 * p[0] + 0.25 * (P[i - 1][0] + P[i + 1][0]), 0.5 * p[1] + 0.25 * (P[i - 1][1] + P[i + 1][1])]));
    // break into stretches of similar width
    const parts = [];
    for (let i = 0; i < P.length - 1; i += 5) { const seg = P.slice(i, i + 6), f = land.flow[cellsR[Math.min(i + 2, cellsR.length - 1)]] || r.flow; parts.push({ path: line(seg), w: 0.55 + 0.034 * Math.sqrt(f) }); }
    return { r, P, parts };
  });
  // hachures: short strokes running downhill, the way old surveys drew relief
  const H = land.H, hach = [new Path2D(), new Path2D(), new Path2D()];
  let seedv = 7; const rnd = () => ((seedv = (seedv * 16807) % 2147483647) / 2147483647);
  for (let y = 2; y < G - 2; y += 1.55) for (let x = 2; x < G - 2; x += 1.55) {
    const px = x + rnd() * 1.4, py = y + rnd() * 1.4, i = Math.floor(px), j = Math.floor(py), c = j * G + i;
    if (!land.land[c] || H[c] < 0.3) continue;
    const gx = (H[c + 2] - H[c - 2]) / 4, gy = (H[c + 2 * G] - H[c - 2 * G]) / 4, m = Math.hypot(gx, gy);
    if (m < 0.012) continue;
    const s = Math.min(1, m * 26), len = 1.1 + 1.7 * s, k = s > 0.72 ? 2 : s > 0.4 ? 1 : 0;
    // light from the north-west leaves those slopes pale
    const lit = (-gx * 0.7 - gy * 0.7) / m; if (lit < -0.25 && rnd() < 0.72) continue;
    const ux = -gx / m, uy = -gy / m;
    hach[k].moveTo((px - ux * len / 2) * U, (py - uy * len / 2) * U); hach[k].lineTo((px + ux * len / 2) * U, (py + uy * len / 2) * U);
  }
  let x0 = SIZE, y0 = SIZE, x1 = 0, y1 = 0;
  for (let i = 0; i < L.length; i++) if (L[i] !== -2) { const x = (i % G) * U, y = Math.floor(i / G) * U; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x + U); y1 = Math.max(y1, y + U); }
  return { cells, wild, coast, landPath, borders: [...borders.values()], rivers, hach, box: [x0, y0, x1, y1] };
}
