// Math.sin, exp and friends may differ in the last digit from one browser to the next,
// and one digit is enough to move a mountain. These use only + - * / and sqrt, which
// every browser rounds the same way, so a sheet number means the same land everywhere.
const LN2 = 0.6931471805599453, PI = 3.141592653589793;
function pow2(n) { let r = 1, b = n < 0 ? 0.5 : 2; n = n < 0 ? -n : n; while (n) { if (n & 1) r *= b; b *= b; n >>= 1; } return r; }
export function exp(x) {
  if (x < -700) return 0; if (x > 700) return Infinity;
  const k = Math.floor(x / LN2 + 0.5), r = x - k * LN2;
  let t = 1, s = 1; for (let i = 1; i < 16; i++) { t = t * r / i; s += t; }
  return s * pow2(k);
}
export function log(x) {
  if (x <= 0) return -Infinity;
  let k = 0; while (x > 1.4142135623730951) { x *= 0.5; k++; } while (x < 0.7071067811865476) { x *= 2; k--; }
  const z = (x - 1) / (x + 1), z2 = z * z; let t = z, s = 0; for (let i = 1; i < 30; i += 2) { s += t / i; t *= z2; }
  return 2 * s + k * LN2;
}
export const pow = (x, p) => (x <= 0 ? 0 : exp(p * log(x)));
export function sin(x) {
  x -= Math.floor(x / (2 * PI) + 0.5) * 2 * PI;
  if (x > PI / 2) x = PI - x; else if (x < -PI / 2) x = -PI - x;
  const x2 = x * x; let t = x, s = x; for (let i = 3; i < 24; i += 2) { t = -t * x2 / (i * (i - 1)); s += t; }
  return s;
}
export const cos = (x) => sin(x + PI / 2);
export const hypot = (a, b) => Math.sqrt(a * a + b * b);
