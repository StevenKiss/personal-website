// Procedural Kilimanjaro: Kibo (flat-topped crater), Mawenzi (jagged east peak),
// the Shira plateau (west), radial erosion, and farmland plains.
// Heights are world units; ~54 at the crater rim.

function hash(x: number, y: number): number {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

export function noise(x: number, y: number): number {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

function fbm(x: number, y: number, oct = 5): number {
  let s = 0, a = 0.5, f = 1;
  for (let i = 0; i < oct; i++) { s += a * noise(x * f, y * f); f *= 2.03; a *= 0.5; }
  return s;
}

function ridged(x: number, y: number, oct = 4): number {
  let s = 0, a = 0.5, f = 1;
  for (let i = 0; i < oct; i++) { const n = 1 - Math.abs(noise(x * f, y * f) * 2 - 1); s += a * n * n; f *= 2.1; a *= 0.5; }
  return s;
}

const smin = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const smax = (a: number, b: number, k: number) => -smin(-a, -b, k);
const sstep = (e0: number, e1: number, x: number) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };

export const RIM = 54;
export const MAWENZI = { x: 52, z: -34 };

export function heightAt(x: number, z: number): number {
  const r = Math.hypot(x, z);
  // Kibo: broad stratovolcano with a soft-clamped summit plateau and crater.
  let h = 64 * Math.pow(Math.max(0, 1 - r / 200), 1.3);
  h = smin(h, RIM, 5);
  h -= 4.5 * (1 - sstep(0, 13, r));                  // crater dip
  h += 1.2 * Math.exp(-((r - 13) ** 2) / 6);          // crater rim lip
  // Mawenzi: steep, jagged, eroded.
  const r2 = Math.hypot(x - MAWENZI.x, z - MAWENZI.z);
  const m = 44 * Math.pow(Math.max(0, 1 - r2 / 62), 2.0) + ridged(x * 0.07, z * 0.07) * 11 * Math.max(0, 1 - r2 / 40);
  h = smax(h, m, 7);
  // Shira plateau to the west.
  const r3 = Math.hypot(x + 78, z - 18);
  const s = smin(30 * Math.pow(Math.max(0, 1 - r3 / 78), 1.1), 22, 4);
  h = smax(h, s, 9);
  // Radial gullies + mid-slope detail (fades out on the summit plateau and far plains).
  const ang = Math.atan2(z, x);
  const slopeW = sstep(4, 18, h) * (1 - sstep(46, 53, h));
  h += (ridged(ang * 5.5 + 10, r * 0.035) - 0.35) * 5 * slopeW;
  h += (fbm(x * 0.03, z * 0.03) - 0.5) * 9 * slopeW;
  // Rolling foothills and farmland.
  h += (fbm(x * 0.012 + 40, z * 0.012) - 0.45) * 7 * (1 - sstep(10, 30, h));
  return Math.max(h, -2);
}

/** Feet above sea level for a world height (trailhead plains → Uhuru Peak). */
export const toFeet = (h: number) => 2600 + (Math.max(0, h) / (RIM + 1.2)) * (19341 - 2600);
