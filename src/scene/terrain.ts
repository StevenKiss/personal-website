// Procedural Kilimanjaro, fitted to the real mountain.
// Horizontal scale: ~10.8 world units per km (crater radius 1.25 km ≈ 13.5 units).
// Vertical: 1 "base" unit ≈ 93 m above the plains, then exaggerated by VEX so the
// massif reads as a mountain on screen (real Kilimanjaro is very broad).
// +x is east, +z is south.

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
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
function segDist(x: number, z: number, ax: number, az: number, bx: number, bz: number) {
  const vx = bx - ax, vz = bz - az, t = clamp01(((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz));
  return Math.hypot(x - (ax + vx * t), z - (az + vz * t));
}

/** Vertical exaggeration applied to every height (zone thresholds elsewhere are in base units). */
export const VEX = 1.5;
export const RIM = 54;                       // crater rim, base units (≈ 5,800 m)
export const MAWENZI = { x: 98, z: -58 };    // ~11 km ENE of Kibo
export const MERU = { x: -440, z: -110 };    // on the western horizon (really ~70 km away)
const SHIRA = { x: -132, z: 0 };             // Shira Plateau centre, ~12 km west
const LAVA_TOWER = { x: -40, z: 20 };
const KIBO_RIM_R = 13.5;

/*
 * Kibo's radial profile (distance in units → base height), fitted to real elevations
 * along the Lemosho / Southern Circuit / Mweka route:
 *   crater rim 5,800 m @1.25 km · Barafu 4,673 m @4 km · Barranco/Karanga ~3,950 m @6 km ·
 *   Millennium 3,950 m @7 km · forest line ~2,800 m @11 km · Mweka Gate 1,640 m @18 km.
 */
const PROFILE: [number, number][] = [
  [0, 55], [13.5, 55], [20, 51.5], [30, 46.5], [43, 42], [60, 37.5], [76, 34],
  [100, 27.5], [120, 22], [160, 14], [195, 8.5], [235, 3.5], [290, 0.5], [600, 0],
];
// Monotone cubic (Fritsch–Carlson) so the profile is smooth with no terraces or overshoot.
const PT = (() => {
  const n = PROFILE.length, d: number[] = [], m: number[] = [];
  for (let i = 0; i < n - 1; i++) d.push((PROFILE[i + 1][1] - PROFILE[i][1]) / (PROFILE[i + 1][0] - PROFILE[i][0]));
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) { m[i] = m[i + 1] = 0; continue; }
    const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b;
    if (s > 9) { const t = 3 / Math.sqrt(s); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; }
  }
  return m;
})();
function profile(r: number) {
  const P = PROFILE; if (r >= P[P.length - 1][0]) return 0;
  let i = 0; while (r > P[i + 1][0]) i++;
  const [x0, y0] = P[i], [x1, y1] = P[i + 1], h = x1 - x0, t = (r - x0) / h;
  const t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * h * PT[i] + (-2 * t3 + 3 * t2) * y1 + (t3 - t2) * h * PT[i + 1];
}

function baseHeight(x: number, z: number): number {
  const r = Math.hypot(x, z), ang = Math.atan2(z, x);
  // Kibo massif + summit cone; the rim is highest on the south side (Uhuru).
  // The upper cone gets extra lift so Kibo towers over the Shira Plateau and the Saddle, as it does in person.
  const kibo = (p: number) => p + 9 * sstep(38, 56, p);
  let h = kibo(profile(r) + 1.0 * Math.sin(ang) * (1 - sstep(20, 45, r)));
  // Crater floor (Reusch crater ring and Ash Pit at the centre), then the rim lip.
  const floor = kibo(55) - 2.6 + 0.9 * Math.exp(-((r - 5) ** 2) / 3) - 1.8 * Math.exp(-(r * r) / 2.5);
  const inCrater = 1 - sstep(KIBO_RIM_R - 2.5, KIBO_RIM_R + 0.5, r);
  h = h * (1 - inCrater) + Math.min(h, floor) * inCrater;
  h += 0.9 * Math.exp(-((r - KIBO_RIM_R) ** 2) / 2.5);
  // The Saddle: a broad, flat alpine desert (~4,400 m) between Kibo and Mawenzi.
  const ds = segDist(x, z, 22, -13, MAWENZI.x, MAWENZI.z);
  h = smax(h, (38.5 + (noise(x * 0.05, z * 0.05) - 0.5) * 1.5) * (1 - sstep(16, 40, ds)), 6);
  // Mawenzi (5,148 m): steep, jagged, eroded.
  const r2 = Math.hypot(x - MAWENZI.x, z - MAWENZI.z);
  h = smax(h, 39 * Math.pow(Math.max(0, 1 - r2 / 46), 1.1) + ridged(x * 0.09, z * 0.09) * 11 * Math.max(0, 1 - r2 / 24), 5);
  // Shira Plateau (~3,500–3,850 m): a broad, gently tilted shoulder that rises toward Kibo,
  // with a low western rim, then a long gradual descent through the forest to Londorossi Gate.
  const dxs = x - SHIRA.x, dzs = z - SHIRA.z, r3 = Math.hypot(dxs, dzs);
  const tilt = 31 + 0.045 * Math.max(-70, Math.min(40, dxs));
  const plateau = tilt * (1 - sstep(55, 165, r3))
    + 1.4 * Math.exp(-((r3 - 62) ** 2) / 60) * sstep(0, 0.7, -dxs / Math.max(r3, 1)) * (1 - sstep(55, 165, r3))
    + ridged(x * 0.05, z * 0.05) * 1.4 * (1 - sstep(50, 100, r3));
  h = smax(h, plateau, 6);
  // Lava Tower: a volcanic plug on Kibo's western slope (~4,600 m).
  const lt = Math.hypot(x - LAVA_TOWER.x, z - LAVA_TOWER.z);
  h += 3.5 * Math.exp(-(lt * lt) / 6);
  // Radial ridges and valleys on the flanks (fade out on the summit cone and the plains).
  const slopeW = sstep(6, 18, h) * (1 - sstep(40, 50, h));
  h += (ridged(ang * 6 + 10, r * 0.03) - 0.4) * 6 * slopeW;
  h += (fbm(x * 0.03, z * 0.03) - 0.5) * 5 * slopeW;
  // The Great Barranco: a deep valley cutting down the south-west flank below Barranco Camp.
  const db = segDist(x, z, -16, 28, -55, 100);
  h -= 5 * Math.exp(-(db * db) / 40) * slopeW;
  // Rolling foothills and farmland.
  h += (fbm(x * 0.012 + 40, z * 0.012) - 0.45) * 7 * (1 - sstep(10, 30, h));
  // Mount Meru (4,566 m) with its horseshoe crater open to the east.
  const rm = Math.hypot(x - MERU.x, z - MERU.z);
  if (rm < 140) {
    const crater = 12 * Math.exp(-((x - MERU.x - 9) ** 2) / 160 - ((z - MERU.z) ** 2) / 90);
    h = smax(h, 50 * Math.pow(1 - rm / 140, 1.5) - crater, 6);
  }
  return Math.max(h, -2);
}

/** World height (vertically exaggerated). */
export function heightAt(x: number, z: number): number { return baseHeight(x, z) * VEX; }

/** Lemosho route waypoints: real elevations, positions at real distances and compass bearings from Kibo. */
export interface Camp { id: string; label: string; ft: number; x: number; z: number; tents: number }
export const CAMPS: Camp[] = [
  { id: "londorossi", label: "LONDOROSSI GATE · 7,380 FT", ft: 7380, x: -246, z: 20, tents: 0 },
  { id: "gate", label: "MORUM BARRIER GATE · 11,483 FT", ft: 11483, x: -174, z: -8, tents: 0 },
  { id: "shira1", label: "SHIRA 1 CAMP · 11,844 FT", ft: 11844, x: -150, z: 6, tents: 9 },
  { id: "shira2", label: "SHIRA 2 CAMP · 12,631 FT", ft: 12631, x: -97, z: 10, tents: 10 },
  { id: "lava", label: "LAVA TOWER · 15,091 FT", ft: 15091, x: -40, z: 20, tents: 0 },
  { id: "barranco", label: "BARRANCO CAMP · 12,795 FT", ft: 12795, x: -33, z: 56, tents: 11 },
  { id: "karanga", label: "KARANGA CAMP · 13,107 FT", ft: 13107, x: 6, z: 66, tents: 8 },
  { id: "barafu", label: "BARAFU CAMP · 15,331 FT", ft: 15331, x: 28, z: 32, tents: 12 },
  { id: "stella", label: "STELLA POINT", ft: 18885, x: 9.5, z: 10.5, tents: 0 },
  { id: "uhuru", label: "UHURU PEAK · 19,341 FT", ft: 19341, x: 1, z: 13.8, tents: 0 },
  { id: "millennium", label: "MILLENNIUM CAMP · 12,959 FT", ft: 12959, x: 48, z: 62, tents: 10 },
  { id: "mweka", label: "MWEKA GATE · 5,381 FT", ft: 5381, x: 75, z: 180, tents: 0 },
];
export const camp = (id: string) => CAMPS.find((c) => c.id === id)!;
/** The dirt road the jeep drives from Londorossi Gate up to the Morum Barrier drop-off (waypoints, x/z). */
export const ROAD: [number, number][] = [[-246, 20], [-234, 9], [-220, 15], [-207, 3], [-193, 7], [-182, -3], [-174, -8]];
export const ASCENT = ["gate","shira1", "shira2", "lava", "barranco", "karanga", "barafu", "stella", "uhuru"];
export const DESCENT = ["uhuru", "stella", "barafu", "millennium", "mweka"];
