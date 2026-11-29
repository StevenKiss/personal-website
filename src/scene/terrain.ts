// Runtime terrain: loads the assets baked by tools/bake_terrain.py (from the real Kilimanjaro model)
// and exposes one height function that every system shares, so nothing floats or sinks.
//
// Terrain & imagery: "Mount Kilimanjaro, Tanzania, Africa 3D" (https://skfb.ly/6UsZJ) by Nate Loper,
// licensed under Creative Commons Attribution 4.0.

export interface Camp { id: string; label: string; ft: number; m: number; x: number; z: number }
export interface RouteMeta {
  credit: string;
  scale: { km: number; vex: number; baseM: number };
  domain: { cx: number; cz: number; half: number; n: number };
  sat: { x0: number; x1: number; z0: number; z1: number };
  palette: number[][];
  mawenzi: { x: number; z: number };
  meru: { x: number; z: number };
  camps: Camp[];
  road: [number, number][];
  ascent: [number, number][];
  descent: [number, number][];
}
export interface TerrainData {
  meta: RouteMeta;
  heights: Float32Array;            // metres, n×n, rows run north→south (+z)
  veg: { n: number; data: Uint8ClampedArray };
}

const ASSET = `${import.meta.env.BASE_URL}terrain/`;

async function pixels(url: string) {
  const blob = await (await fetch(url)).blob();
  const bmp = await createImageBitmap(blob, { colorSpaceConversion: "none", premultiplyAlpha: "none" });
  const c = document.createElement("canvas"); c.width = bmp.width; c.height = bmp.height;
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.drawImage(bmp, 0, 0);
  return { w: bmp.width, h: bmp.height, data: g.getImageData(0, 0, bmp.width, bmp.height).data };
}

export async function loadTerrain(): Promise<TerrainData> {
  const [meta, hp, vp] = await Promise.all([
    fetch(`${ASSET}route.json`).then((r) => r.json() as Promise<RouteMeta>),
    pixels(`${ASSET}height.png`),
    pixels(`${ASSET}veg.png`),
  ]);
  const heights = new Float32Array(hp.w * hp.h);
  for (let i = 0; i < heights.length; i++) heights[i] = (hp.data[i * 4] * 256 + hp.data[i * 4 + 1]) / 8;
  return { meta, heights, veg: { n: vp.w, data: vp.data } };
}

export const satelliteUrl = (quality: "high" | "low") => `${ASSET}${quality === "high" ? "sat-2k" : "sat-1k"}.webp`;

/* ---------------- deterministic noise (shared by mesh detail and scattering) ---------------- */
function hash(x: number, y: number, s: number): number {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
export function noise(x: number, y: number, s = 0): number {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

/** Elevation in metres at world (x, z): baked macro shape + fine erosion detail (zero on camp pads). */
export function makeElevation(t: TerrainData) {
  const { cx, cz, half, n } = t.meta.domain;
  const H = t.heights, step = (2 * half) / (n - 1), x0 = cx - half, z0 = cz - half;
  const camps = t.meta.camps;
  const macro = (x: number, z: number) => {
    const fx = Math.min(n - 1.001, Math.max(0, (x - x0) / step)), fz = Math.min(n - 1.001, Math.max(0, (z - z0) / step));
    const ix = Math.floor(fx), iz = Math.floor(fz), tx = fx - ix, tz = fz - iz;
    const a = H[iz * n + ix], b = H[iz * n + ix + 1], c = H[(iz + 1) * n + ix], d = H[(iz + 1) * n + ix + 1];
    return a + (b - a) * tx + (c - a) * tz + (a - b - c + d) * tx * tz;
  };
  return (x: number, z: number) => {
    const m = macro(x, z);
    // ridged erosion detail, stronger on the open upper slopes
    const r1 = 1 - Math.abs(noise(x * 0.22, z * 0.22, 3) * 2 - 1);
    const r2 = 1 - Math.abs(noise(x * 0.55, z * 0.55, 7) * 2 - 1);
    const amp = 10 + 26 * Math.min(1, Math.max(0, (m - 2600) / 1400));
    let pad = 1;
    for (const c of camps) { const d2 = (c.x - x) ** 2 + (c.z - z) ** 2; if (d2 < 36) pad = Math.min(pad, Math.max(0, (Math.sqrt(d2) - 2.5) / 3.5)); }
    return m + ((r1 * r1 - 0.45) * amp + (r2 - 0.5) * amp * 0.45) * pad;
  };
}
