let raf = 0;
export function snow(cv) {
  cancelAnimationFrame(raf); if (!cv || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const g = cv.getContext('2d'), d = Math.min(2, devicePixelRatio || 1); let w = 0, hh = 0, F = [];
  const size = () => { const r = cv.getBoundingClientRect(); w = r.width; hh = r.height; cv.width = w * d; cv.height = hh * d; F = Array.from({ length: Math.round(w * hh / 3400) }, () => ({ x: Math.random() * w, y: Math.random() * hh, r: 0.6 + Math.random() * 1.7, v: 9 + Math.random() * 17, p: Math.random() * 7 })); };
  size(); let last = performance.now();
  const step = (t) => { if (!cv.isConnected) return; const dt = Math.min(0.05, (t - last) / 1000); last = t; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, hh); g.fillStyle = 'rgba(255,255,255,.8)';
    for (const f of F) { f.y += f.v * dt; f.x += Math.sin(t / 1400 + f.p) * 6 * dt; if (f.y > hh) { f.y = -4; f.x = Math.random() * w; } const u = f.x / w, y = (f.y - 44) / (hh - 44), roof = 0.09 + Math.abs(u - 0.44) * 0.56; if (u > 0.06 && u < 0.83 && y > roof && y < 0.82) continue; if (u >= 0.83 && u < 0.975 && y > 0.63 && y < 0.82) continue; if (y > 0.84) continue; g.beginPath(); g.arc(f.x, f.y, f.r, 0, 7); g.fill(); }
    raf = requestAnimationFrame(step); };
  raf = requestAnimationFrame(step); addEventListener('resize', () => cv.isConnected && size(), { passive: true });
}
