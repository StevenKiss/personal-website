import * as THREE from "three";
import { loadTerrain, makeElevation, noise, satelliteUrl, type Camp, type TerrainData } from "./terrain";

export type Quality = "high" | "low";

/* ======================================================================
   Kilimanjaro, real terrain. One height grid drives everything: the ground
   mesh, trails (painted into the ground), camps, trees, tents, the jeep, the
   hiker and the camera. Heights are looked up with the same triangle maths
   the GPU uses, so nothing floats, sinks or clips.
   ====================================================================== */

interface Preset {
  zenith: string; horizon: string; sunDir: [number, number, number]; sun: string; sunI: number;
  ambSky: string; ambGround: string; ambI: number; fog: string; fogD: number; stars: number; cloud: string; glow: number;
}
const P: Record<string, Preset> = {
  afternoon: { zenith: "#355d9e", horizon: "#f0c79e", sunDir: [-0.75, 0.38, 0.35], sun: "#ffe0b4", sunI: 1.15, ambSky: "#90a2cc", ambGround: "#4a3a2a", ambI: 0.6, fog: "#c9ae98", fogD: 0.0012, stars: 0, cloud: "#fff3e6", glow: 0.6 },
  dusk:      { zenith: "#1a2350", horizon: "#e48a5e", sunDir: [-0.85, 0.07, 0.2], sun: "#ffb27c", sunI: 1.15, ambSky: "#7484b8", ambGround: "#3a2a20", ambI: 0.7, fog: "#8c6474", fogD: 0.0014, stars: 0.15, cloud: "#f1b494", glow: 1.3 },
  blue:      { zenith: "#0d1537", horizon: "#46497a", sunDir: [-0.9, -0.02, 0.3], sun: "#9a96d8", sunI: 0.8, ambSky: "#5a6aa6", ambGround: "#1c1c2c", ambI: 0.82, fog: "#2e3463", fogD: 0.0017, stars: 0.6, cloud: "#7a7cab", glow: 0.4 },
  night:     { zenith: "#050914", horizon: "#141c3e", sunDir: [0.3, 0.65, 0.5], sun: "#a3b2d4", sunI: 0.75, ambSky: "#36416a", ambGround: "#131624", ambI: 0.82, fog: "#121a3a", fogD: 0.0016, stars: 1, cloud: "#46507a", glow: 0 },
  sunrise:   { zenith: "#26386f", horizon: "#ff9c5c", sunDir: [0.97, 0.08, 0.15], sun: "#ffc68c", sunI: 1.35, ambSky: "#6e7cae", ambGround: "#3a2a24", ambI: 0.55, fog: "#d88f7c", fogD: 0.0014, stars: 0.05, cloud: "#ffd2b4", glow: 1.4 },
  day:       { zenith: "#3c6eb0", horizon: "#cfe0ec", sunDir: [0.45, 0.68, 0.35], sun: "#fff3dc", sunI: 1.05, ambSky: "#8eaad0", ambGround: "#4a4030", ambI: 0.62, fog: "#b9cede", fogD: 0.0011, stars: 0, cloud: "#ffffff", glow: 0.3 },
  golden:    { zenith: "#4a72a6", horizon: "#f2c18e", sunDir: [-0.6, 0.28, 0.5], sun: "#ffd9a8", sunI: 1.15, ambSky: "#90a6c8", ambGround: "#4a3a2a", ambI: 0.62, fog: "#d8bc9e", fogD: 0.0012, stars: 0, cloud: "#fff0dc", glow: 0.8 },
};

/** Camera rig around the actor: yaw is relative to the actor's heading. */
interface Rig { yaw: number; dist: number; height: number; ahead: number; lift: number }
interface Stop { preset: string; accent: string; band: [number, number]; labels: string[]; rig?: Rig }
const CHASE: Rig = { yaw: Math.PI + 0.5, dist: 23, height: 10, ahead: 1.5, lift: 1.2 };
const DRIVE: Rig = { yaw: Math.PI + 0.45, dist: 27, height: 12, ahead: 2, lift: 1.2 };
const STOPS: Stop[] = [
  { preset: "afternoon", accent: "#e7c77a", band: [-1, -1], labels: ["uhuru"] },                                                                        // 0 Londorossi Gate
  { preset: "afternoon", accent: "#93d6a4", band: [3450, 3800], labels: ["shira1"], rig: { yaw: 2.2, dist: 34, height: 15, ahead: 1, lift: 1.5 } },       // 1 Shira 1
  { preset: "dusk", accent: "#cfb0e0", band: [3650, 3950], labels: ["shira2"], rig: { yaw: 0.35, dist: 28, height: 11, ahead: -2, lift: 2.5 } },          // 2 Shira 2: turn back to Meru at sunset
  { preset: "blue", accent: "#e3ad72", band: [3850, 4650], labels: ["lava", "barranco"], rig: { yaw: 1.7, dist: 36, height: 17, ahead: 1, lift: 2 } },  // 3 Lava Tower → Barranco
  { preset: "night", accent: "#a9d2f0", band: [4400, 5000], labels: ["karanga", "barafu"], rig: { yaw: -1.9, dist: 30, height: 13, ahead: 1, lift: 2 } }, // 4 Barafu
  { preset: "sunrise", accent: "#f2c46d", band: [5600, 6000], labels: ["uhuru", "stella"] },                                                            // 5 Uhuru
  { preset: "day", accent: "#f2a65a", band: [3700, 4100], labels: ["millennium", "uhuru"] },                                                            // 6 Millennium
  { preset: "day", accent: "#e7c77a", band: [2600, 3300], labels: ["uhuru"] },                                                                          // 7 Mweka trail
  { preset: "day", accent: "#a9d2f0", band: [1800, 2700], labels: ["mweka"] },                                                                          // 8 rainforest
  { preset: "golden", accent: "#e7c77a", band: [1400, 1900], labels: ["mweka", "uhuru"] },                                                              // 9 Mweka Gate
];
export const STOP_COUNT = STOPS.length;

/** Presets parsed once into THREE objects so the per-frame lighting blend allocates nothing. */
interface PresetObj { zenith: THREE.Color; horizon: THREE.Color; sunDir: THREE.Vector3; sun: THREE.Color; sunI: number; ambSky: THREE.Color; ambGround: THREE.Color; ambI: number; fog: THREE.Color; fogD: number; stars: number; cloud: THREE.Color; glow: number }
const PO: Record<string, PresetObj> = Object.fromEntries(Object.entries(P).map(([k, p]) => [k, {
  zenith: new THREE.Color(p.zenith), horizon: new THREE.Color(p.horizon), sunDir: new THREE.Vector3(...p.sunDir), sun: new THREE.Color(p.sun), sunI: p.sunI,
  ambSky: new THREE.Color(p.ambSky), ambGround: new THREE.Color(p.ambGround), ambI: p.ambI, fog: new THREE.Color(p.fog), fogD: p.fogD, stars: p.stars, cloud: new THREE.Color(p.cloud), glow: p.glow,
}]));
const ACCENT = STOPS.map((st) => new THREE.Color(st.accent));
const SNOW = new THREE.Color("#f4f8ff"), MOTES = new THREE.Color("#ffe6b0");
const T = { a: new THREE.Color(), b: new THREE.Color(), v: new THREE.Vector3() };

/* ---------------------------------------------------------------- shaders */
// All noise comes from one small tiling texture, so shaders do texture reads instead of maths.
const GLSL_SHADE = /* glsl */ `
uniform vec3 uSunDir, uSun, uAmbSky, uAmbGround, uFog;
uniform float uFogD, uTime, uShadow;
uniform sampler2D uNoise;
float n2(vec2 p){ return texture2D(uNoise, p).r; }
vec3 shade(vec3 col, vec3 n, vec3 w){
  float diff = max(dot(n, normalize(uSunDir)), 0.0);
#ifdef CLOUD_SHADOWS
  vec2 p = w.xz*0.0032 + vec2(uTime*0.0045, uTime*0.002);
  float cs = smoothstep(0.52, 0.72, n2(p + n2(p*1.9)*0.25));
  diff *= 1.0 - cs*0.55*uShadow;
#endif
  vec3 amb = mix(uAmbGround, uAmbSky, n.y*0.5+0.5);
  return col*(amb + uSun*diff);
}
vec3 fogged(vec3 c, vec3 w){ float d = length(w - cameraPosition); float f = 1.0 - exp(-pow(d*uFogD, 2.0)); return mix(c, uFog, clamp(f,0.0,1.0)); }
`;

const TERRAIN_VERT = /* glsl */ `
varying vec3 vN; varying vec3 vW;
void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`;

const TERRAIN_FRAG = /* glsl */ `
uniform sampler2D uSat, uRoute, uRouteT;
uniform vec4 uSatRect;      // x0, z0, 1/w, 1/h
uniform vec4 uRouteRect;    // x0, z0, 1/w, 1/h
uniform vec3 uPal[22];
uniform vec3 uAccent; uniform vec2 uBand;
uniform float uAsc, uDesc, uYtoM, uBaseM, uNight;
uniform vec3 uHiker;
varying vec3 vN; varying vec3 vW;
${GLSL_SHADE}
vec3 palette(float m){ float f = clamp((m - 800.0) / 250.0, 0.0, 20.999); int i = int(f); return mix(uPal[i], uPal[i+1], fract(f)); }
void main(){
  vec3 n = normalize(vN);
  float m = vW.y * uYtoM + uBaseM;                       // real elevation in metres
  float slope = 1.0 - n.y;
  float d1 = n2(vW.xz*0.031);
#ifdef LITE
  float d2 = 0.5;                                       // Lite: skip the fine-detail lookup
#else
  float d2 = n2(vW.xz*0.17);
#endif
  vec3 col = palette(m + (d1 - 0.5) * 220.0) * (0.86 + 0.28*d2);
  col = mix(col, vec3(0.30,0.28,0.26), smoothstep(0.5, 0.85, slope) * step(2600.0, m));
  // satellite imagery of the real mountain, faded in from its edges
  vec2 su = vec2((vW.x - uSatRect.x) * uSatRect.z, 1.0 - (vW.z - uSatRect.y) * uSatRect.w);
  if (su.x > 0.0 && su.x < 1.0 && su.y > 0.0 && su.y < 1.0) {
    vec2 e = min(su, 1.0 - su) / vec2(uSatRect.z, uSatRect.w);
    float fade = smoothstep(0.0, 16.0, min(e.x, e.y));
    vec3 sat = texture2D(uSat, su).rgb * (0.9 + 0.2*d2);
    col = mix(col, sat * 1.08, fade * 0.92);
  }
  vec3 lit = shade(col, n, vW);
  // contour lines every 100 m, glowing in the current zone's colour
  float c = m / 100.0; float fw = fwidth(c);
  float line = 1.0 - smoothstep(0.0, fw*1.3, abs(fract(c-0.5)-0.5));
  float band = smoothstep(uBand.x-40.0, uBand.x+40.0, m) * (1.0 - smoothstep(uBand.y-40.0, uBand.y+40.0, m));
  lit += vec3(1.0)*line*0.02;
  lit += uAccent * line * band * (0.22 + 0.12*sin(uTime*1.6 - m*0.01));
  // trails painted into the ground: road, ascent (gold once walked), descent (ice blue once walked)
  vec2 ru = (vW.xz - uRouteRect.xy) * uRouteRect.zw;
  if (ru.x > 0.0 && ru.x < 1.0 && ru.y > 0.0 && ru.y < 1.0) {
    vec4 cv = texture2D(uRoute, ru);          // soft line coverage: R ascent, G descent, B road
    vec4 tv = texture2D(uRouteT, ru);         // distance along the route: R ascent, G descent
    vec3 aa = max(fwidth(cv.rgb), vec3(0.02));
    vec3 edge = smoothstep(0.5 - aa, 0.5 + aa, cv.rgb);   // crisp, anti-aliased edges at any zoom
    lit = mix(lit, shade(vec3(0.42,0.33,0.24), n, vW), edge.b * 0.85);
    float asc = edge.r, dsc = edge.g;
    float ascDone = step(tv.r, uAsc), dscDone = step(tv.g, uDesc);
    vec3 todo = vec3(0.95,0.92,0.86) * (0.38 + 0.25*uNight);
    lit = mix(lit, mix(todo, vec3(1.0,0.76,0.3) * 1.25, ascDone), asc * 0.9);
    lit = mix(lit, mix(todo, vec3(0.6,0.85,1.0) * 1.15, dscDone), dsc * (1.0 - asc*ascDone) * 0.9);
  }
  // soft light pool around the hiker (their headlamp at night)
  float hd = length(vW.xz - uHiker.xz);
  lit += vec3(1.0,0.85,0.55) * exp(-hd*hd/9.0) * (0.12 + 0.55*uNight);
  gl_FragColor = vec4(fogged(lit, vW), 1.0);
}`;

const INST_VERT = /* glsl */ `
uniform float uTime, uSway; uniform vec3 uColor;
varying vec3 vN; varying vec3 vW; varying vec3 vC;
void main(){
#ifdef USE_INSTANCING
  mat4 im = instanceMatrix;
#else
  mat4 im = mat4(1.0);
#endif
  vec4 w = modelMatrix * im * vec4(position,1.0);
  float s = uSway * max(position.y, 0.0);
  w.x += sin(uTime*1.3 + w.z*0.15) * s; w.z += cos(uTime*1.1 + w.x*0.15) * s * 0.6;
  vW = w.xyz;
  vN = normalize(mat3(modelMatrix) * mat3(im) * normal);
#ifdef USE_INSTANCING_COLOR
  vC = instanceColor * uColor;
#else
  vC = uColor;
#endif
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const INST_FRAG = /* glsl */ `
uniform vec3 uGlowColor; uniform float uGlow;
varying vec3 vN; varying vec3 vW; varying vec3 vC;
${GLSL_SHADE}
void main(){ vec3 c = shade(vC, normalize(vN), vW) + uGlowColor * uGlow; gl_FragColor = vec4(fogged(c, vW), 1.0); }`;

const SKY_VERT = /* glsl */ `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;
const SKY_FRAG = /* glsl */ `
uniform vec3 uZenith, uHorizon, uFog, uSun, uSunDir; uniform float uGlow;
varying vec3 vDir;
void main(){ vec3 d = normalize(vDir); float y = d.y;
  vec3 col = mix(uHorizon, uZenith, pow(smoothstep(-0.02,0.65,y),0.75));
  col = mix(col, uFog, smoothstep(0.02,-0.12,y));
  float s = max(dot(d, normalize(uSunDir)), 0.0);
  col += uSun * (pow(s,600.0)*3.0 + pow(s,10.0)*0.28*uGlow + pow(s,3.0)*0.08*uGlow);
  gl_FragColor = vec4(col,1.0); }`;

const CLOUD_VERT = /* glsl */ `varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.0); vW=w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`;
const CLOUD_FRAG = /* glsl */ `
uniform vec3 uColor, uFog; uniform float uTime, uOpacity, uScale, uFogD; uniform sampler2D uNoise;
varying vec3 vW;
void main(){
  vec2 p = vW.xz*uScale + vec2(uTime*0.0045, uTime*0.002);
  float n = texture2D(uNoise, p + texture2D(uNoise, p*1.9).r*0.25).r;
  float a = smoothstep(0.52,0.72,n) * uOpacity;
  float d = length(vW - cameraPosition);
  a *= smoothstep(4.0, 30.0, d);
  vec3 col = mix(uColor*0.74, uColor, smoothstep(0.55,0.8,n));
  float fog = 1.0 - exp(-pow(d*uFogD*0.8, 2.0));
  gl_FragColor = vec4(mix(col, uFog, fog), a*(1.0-fog*0.7)); }`;

const PART_VERT = /* glsl */ `
uniform float uTime, uSize, uBox, uFall; uniform vec3 uCam; attribute float aSeed; varying float vA;
void main(){
  vec3 p = position * uBox;
  p.y -= uTime * uFall * (0.6 + aSeed);
  p.x += sin(uTime*0.4 + aSeed*30.0)*3.0 + uTime*uFall*0.9;
  p = uCam + mod(p - uCam + uBox*0.5, uBox) - uBox*0.5;
  vec4 mv = viewMatrix * vec4(p,1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = min(uSize * (0.5 + aSeed) * (90.0 / max(-mv.z, 1.0)), 4.5);
  vA = smoothstep(uBox*0.5, uBox*0.15, length(p - uCam));
}`;
const PART_FRAG = /* glsl */ `
uniform vec3 uColor; uniform float uOpacity; varying float vA;
void main(){ float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard; gl_FragColor = vec4(uColor, (1.0 - d*2.0) * uOpacity * vA); }`;

/* ---------------------------------------------------------------- helpers */
const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const UP = v3(0, 1, 0);
const col = (h: string) => new THREE.Color(h);
const ease = (t: number) => t * t * (3 - 2 * t);
const sstep = (e0: number, e1: number, x: number) => ease(Math.min(1, Math.max(0, (x - e0) / (e1 - e0))));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const angLerp = (a: number, b: number, t: number) => { let d = (b - a) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return a + d * t; };
function mulberry32(a: number) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function table(xs: number[], ys: number[], x: number) {
  if (x <= xs[0]) return ys[0];
  for (let i = 0; i < xs.length - 1; i++) if (x <= xs[i + 1]) return lerp(ys[i], ys[i + 1], (x - xs[i]) / (xs[i + 1] - xs[i]));
  return ys[ys.length - 1];
}

/** A 2D polyline with cumulative lengths, sampled by distance (heights come from the ground). */
class Path {
  lens: number[] = [0];
  constructor(public pts: [number, number][]) { for (let i = 1; i < pts.length; i++) this.lens.push(this.lens[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); }
  get length() { return this.lens[this.lens.length - 1]; }
  at(d: number): [number, number] {
    d = Math.max(0, Math.min(this.length, d));
    let lo = 0, hi = this.lens.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (this.lens[m] < d) lo = m; else hi = m; }
    const t = (d - this.lens[lo]) / Math.max(1e-6, this.lens[hi] - this.lens[lo]);
    return [lerp(this.pts[lo][0], this.pts[hi][0], t), lerp(this.pts[lo][1], this.pts[hi][1], t)];
  }
  /** Heading averaged over a stretch of trail, so the camera doesn't twitch on switchbacks. */
  heading(d: number) {
    const a = this.at(d - 6), b = this.at(d + 14);
    const h = v3(b[0] - a[0], 0, b[1] - a[1]);
    return h.lengthSq() > 1e-6 ? h.normalize() : v3(1, 0, 0);
  }
  nearest(x: number, z: number) { let best = 0, bd = Infinity; this.pts.forEach((p, k) => { const d = (p[0] - x) ** 2 + (p[1] - z) ** 2; if (d < bd) { bd = d; best = k; } }); return this.lens[best]; }
}

/** Tileable fbm value-noise texture — replaces per-pixel noise maths in every shader. */
function makeNoiseTexture(size = 256) {
  const data = new Uint8Array(size * size * 4);
  const P0 = 8;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let s = 0, a = 0.5;
    for (let o = 0; o < 5; o++) {
      const per = P0 << o, f = per / size, fx = x * f, fy = y * f;
      const xi = Math.floor(fx), yi = Math.floor(fy), xf = fx - xi, yf = fy - yi;
      const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
      const g = (ix: number, iy: number) => noise(((ix % per) + per) % per, ((iy % per) + per) % per, 31 + o);
      const A = g(xi, yi), B = g(xi + 1, yi), C = g(xi, yi + 1), D = g(xi + 1, yi + 1);
      s += a * (A + (B - A) * u + (C - A) * v + (A - B - C + D) * u * v); a *= 0.5;
    }
    const i = (y * size + x) * 4, val = Math.round(Math.min(1, s / 0.97) * 255);
    data[i] = val; data[i + 1] = val; data[i + 2] = val; data[i + 3] = 255;
  }
  const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}

interface Pose { pos: THREE.Vector3; target: THREE.Vector3 }
export interface SceneOpts { mobile: boolean; reducedMotion: boolean; quality: Quality }

export class MountainScene {
  /** Load the baked terrain, then build. */
  static async create(canvas: HTMLCanvasElement, opts: SceneOpts) {
    const [terrain, sat] = await Promise.all([loadTerrain(), new THREE.TextureLoader().loadAsync(satelliteUrl(opts.quality))]);
    return new MountainScene(canvas, opts, terrain, sat);
  }

  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(56, 1, 0.3, 3200);
  private clock = new THREE.Clock();
  private noiseTex: THREE.DataTexture;
  private U: Record<string, THREE.IUniform>;
  private defines: Record<string, string>;
  private T: TerrainData;
  private elev: (x: number, z: number) => number;
  private km: number; private vex: number; private baseM: number;
  private xs!: Float32Array; private zs!: Float32Array; private gy!: Float32Array; private seg = 0;
  private warp = { cx: 0, cz: 0, half: 0, k: 2.0, sk: 0 };
  private terrainMat!: THREE.ShaderMaterial;
  private skyMat!: THREE.ShaderMaterial; private sky!: THREE.Mesh; private stars!: THREE.Points;
  private clouds: THREE.ShaderMaterial[] = [];
  private tentMat!: THREE.ShaderMaterial;
  private particles?: THREE.ShaderMaterial;
  private partPoints?: THREE.Points;
  private glows: THREE.Sprite[] = [];
  private labels = new Map<string, THREE.Sprite>();
  private trailCells = new Set<string>();
  private road!: Path; private ascent!: Path; private journey!: Path; private descent!: Path;
  private stopDist: number[] = []; private descStops: number[] = [];
  private jeep!: THREE.Group; private wheels: THREE.Object3D[] = [];
  private hiker!: THREE.Group; private legs: THREE.Object3D[] = []; private arms: THREE.Object3D[] = []; private headlamp!: THREE.Sprite;
  private walk = { phase: 0, amp: 0, lastD: 0 };
  private heading = v3(1, 0, 0);
  private opening!: Pose; private summitPose!: Pose;
  private stop = 0; private sS = 0;
  private camPos = v3(); private camTarget = v3(); private camInit = false;
  private pointer = new THREE.Vector2(); private pointerS = new THREE.Vector2();
  private raf = 0; private running = false; private disposed = false;
  private reduced: boolean; private quality: Quality; private mobile: boolean;
  private perf = { t: 0, frames: 0, warm: 0, ratio: 1, maxRatio: 1, slowSent: false, lastRender: 0 };
  private idle = false; private lastUi = 0; private lastCam = v3(); private lastPtr = new THREE.Vector2();
  private lastAlt = -1;
  onFirstFrame?: () => void;
  onSlow?: () => void;
  onAltitude?: (feet: number) => void;
  /** Live position for the mini trail map: world x/z plus ascent/descent progress (0..1). */
  onPosition?: (p: { x: number; z: number; asc: number; desc: number }) => void;
  private lastPos = { x: 1e9, z: 1e9, asc: -1, desc: -1 };

  private constructor(canvas: HTMLCanvasElement, opts: SceneOpts, terrain: TerrainData, sat: THREE.Texture) {
    this.reduced = opts.reducedMotion; this.quality = opts.quality; this.mobile = opts.mobile;
    const hi = opts.quality === "high";
    this.T = terrain;
    this.km = terrain.meta.scale.km; this.vex = terrain.meta.scale.vex; this.baseM = terrain.meta.scale.baseM;
    this.elev = makeElevation(terrain);

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: hi, powerPreference: hi ? "high-performance" : "default" });
    this.perf.maxRatio = Math.min(window.devicePixelRatio, hi ? (opts.mobile ? 1.5 : 1.75) : 1);
    this.perf.ratio = this.perf.maxRatio;
    this.renderer.setPixelRatio(this.perf.ratio);
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    sat.colorSpace = THREE.NoColorSpace; sat.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    this.defines = hi ? { CLOUD_SHADOWS: "" } : { LITE: "" };
    this.noiseTex = makeNoiseTexture(256);
    this.U = {
      uSunDir: { value: v3() }, uSun: { value: col("#fff") }, uAmbSky: { value: col("#fff") }, uAmbGround: { value: col("#000") },
      uFog: { value: col("#000") }, uFogD: { value: 0.0014 }, uTime: { value: 0 }, uShadow: { value: 0 }, uNoise: { value: this.noiseTex },
    };

    this.buildGround(hi ? 560 : 280, sat);
    this.buildPaths();
    this.buildRouteMask();
    this.buildSky();
    this.buildClouds(hi ? 2 : 1);
    this.buildVegetation(hi);
    this.buildTents();
    this.buildLandmarks();
    this.buildCampMarkers();
    this.buildActors();
    if (hi && !this.reduced) this.buildParticles();
    this.buildFixedPoses();

    // Compile every material up front, including objects hidden at the start (the hiker, stars,
    // particles). Otherwise the hiker's first appearance at the gate stalls a frame mid-drive.
    const hidden: THREE.Object3D[] = [];
    this.scene.traverse((o) => { if (!o.visible) { hidden.push(o); o.visible = true; } });
    this.renderer.compile(this.scene, this.camera);
    hidden.forEach((o) => { o.visible = false; });

    this.resize();
    window.addEventListener("resize", this.resize);
    document.addEventListener("visibilitychange", this.onVis);
    this.running = true;
    this.loop();
  }

  setStop(s: number) { this.stop = Math.max(0, Math.min(STOP_COUNT - 1, s)); }

  /** Journey distance at scroll stops 0, 0.55 (Morum drop-off) and 1 (Shira 1): lets "Start the drive" pace by distance. */
  get routeStops() { return this.stopDist.slice(0, 3); }

  /** During the automated drive, render at standard resolution so the GPU has headroom; restore afterwards. */
  private motion = false;
  setMotion(on: boolean) {
    if (on === this.motion) return;
    this.motion = on;
    this.renderer.setPixelRatio(on ? Math.min(this.perf.ratio, 1) : this.perf.ratio);
    this.resize();
  }
  /** Jump straight to a stop with no fly-through (used for rendered stills). */
  jump(s: number) { this.setStop(s); this.sS = this.stop; this.camInit = false; }
  setPointer(x: number, y: number) { if (!this.reduced) this.pointer.set(x, y); }

  /* ================================================================ ground */
  private toY = (m: number) => ((m - this.baseM) / 1000) * this.km * this.vex;
  private toM = (y: number) => (y / (this.km * this.vex)) * 1000 + this.baseM;

  private buildGround(seg: number, sat: THREE.Texture) {
    const d = this.T.meta.domain;
    const W = this.warp; W.cx = d.cx; W.cz = d.cz; W.half = d.half; W.sk = Math.sinh(W.k);
    this.seg = seg;
    const n1 = seg + 1;
    // a warped grid: vertices are densest around the mountain and the route, sparse toward the horizon
    const off = new Float32Array(n1);
    for (let i = 0; i < n1; i++) { const u = -1 + (2 * i) / seg; off[i] = (W.half * Math.sinh(W.k * u)) / W.sk; }
    this.xs = new Float32Array(n1); this.zs = new Float32Array(n1);
    for (let i = 0; i < n1; i++) { this.xs[i] = W.cx + off[i]; this.zs[i] = W.cz + off[i]; }
    const pos = new Float32Array(n1 * n1 * 3); this.gy = new Float32Array(n1 * n1);
    for (let iz = 0; iz < n1; iz++) for (let ix = 0; ix < n1; ix++) {
      const k = iz * n1 + ix, x = this.xs[ix], z = this.zs[iz], y = this.toY(this.elev(x, z));
      this.gy[k] = y; pos[k * 3] = x; pos[k * 3 + 1] = y; pos[k * 3 + 2] = z;
    }
    const idx = new Uint32Array(seg * seg * 6); let p = 0;
    for (let iz = 0; iz < seg; iz++) for (let ix = 0; ix < seg; ix++) {
      const a = iz * n1 + ix, b = (iz + 1) * n1 + ix, c = (iz + 1) * n1 + ix + 1, dd = iz * n1 + ix + 1;
      idx[p++] = a; idx[p++] = b; idx[p++] = dd; idx[p++] = b; idx[p++] = c; idx[p++] = dd;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setIndex(new THREE.BufferAttribute(idx, 1));
    geo.computeVertexNormals();
    geo.computeBoundingSphere();

    // colour by elevation: satellite averages where the model has imagery, a lush forest belt and farmland below
    const pal: THREE.Vector3[] = [];
    for (let i = 0; i < 22; i++) {
      const e = 800 + i * 250, row = this.T.meta.palette.find((r) => r[0] === e);
      let c: [number, number, number];
      if (row && row.length === 4) c = [row[1], row[2], row[3]];
      else if (e < 1500) c = [0.36, 0.38, 0.21];
      else if (e < 1800) c = [0.24, 0.31, 0.16];
      else c = [0.13, 0.23, 0.12];
      const v = v3(...c);
      if (e >= 1800 && e <= 2600) v.lerp(v3(0.12, 0.22, 0.11), 0.6);
      pal.push(v);
    }
    const s = this.T.meta.sat;
    this.terrainMat = new THREE.ShaderMaterial({
      vertexShader: TERRAIN_VERT, fragmentShader: TERRAIN_FRAG, defines: this.defines,
      uniforms: {
        ...this.U,
        uSat: { value: sat }, uSatRect: { value: new THREE.Vector4(s.x0, s.z0, 1 / (s.x1 - s.x0), 1 / (s.z1 - s.z0)) },
        uRoute: { value: null }, uRouteT: { value: null }, uRouteRect: { value: new THREE.Vector4() },
        uPal: { value: pal }, uAccent: { value: col("#fff") }, uBand: { value: new THREE.Vector2(-1, -1) },
        uAsc: { value: 0 }, uDesc: { value: 0 }, uYtoM: { value: 1000 / (this.km * this.vex) }, uBaseM: { value: this.baseM }, uNight: { value: 0 },
        uHiker: { value: v3(0, -999, 0) },
      },
    });
    this.scene.add(new THREE.Mesh(geo, this.terrainMat));
  }

  /** Exact ground height at (x, z): the same triangle the GPU draws there. */
  ground(x: number, z: number): number {
    const W = this.warp, seg = this.seg, n1 = seg + 1;
    const gi = (v: number, c: number) => Math.min(seg - 1e-4, Math.max(0, ((Math.asinh(((v - c) / W.half) * W.sk) / W.k + 1) / 2) * seg));
    const ix = Math.floor(gi(x, W.cx)), iz = Math.floor(gi(z, W.cz));
    const tx = Math.min(1, Math.max(0, (x - this.xs[ix]) / (this.xs[ix + 1] - this.xs[ix])));
    const tz = Math.min(1, Math.max(0, (z - this.zs[iz]) / (this.zs[iz + 1] - this.zs[iz])));
    const G = this.gy, a = G[iz * n1 + ix], b = G[(iz + 1) * n1 + ix], c = G[(iz + 1) * n1 + ix + 1], d = G[iz * n1 + ix + 1];
    return tx + tz <= 1 ? a + (d - a) * tx + (b - a) * tz : c + (b - c) * (1 - tx) + (d - c) * (1 - tz);
  }

  /* ================================================================ route */
  private camp(id: string): Camp { return this.T.meta.camps.find((c) => c.id === id)!; }

  private buildPaths() {
    const m = this.T.meta;
    this.road = new Path(m.road);
    this.ascent = new Path(m.ascent);
    this.journey = new Path([...m.road, ...m.ascent.slice(1)]);
    this.descent = new Path(m.descent);
    for (const pts of [m.road, m.ascent, m.descent]) for (const [x, z] of pts) {
      const cx = Math.floor(x / 3), cz = Math.floor(z / 3);
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) this.trailCells.add(`${cx + i},${cz + j}`);
    }
    const R = this.road.length;
    const jd = (id: string) => R + this.ascent.nearest(this.camp(id).x, this.camp(id).z);
    // scroll stop → distance along the journey (0 = Londorossi, 0.55 = Morum Barrier Gate, 1..4 camps, 5 = Uhuru)
    this.stopDist = [0, R, jd("shira1"), jd("shira2"), jd("barranco"), jd("barafu"), this.journey.length];
    const D = this.descent;
    this.descStops = [0, D.nearest(this.camp("millennium").x, this.camp("millennium").z), D.length * 0.72, D.length * 0.93, D.length];
  }

  /** Trails painted into the terrain: a soft-edged coverage texture (sharpened in the shader) + a progress texture. */
  private buildRouteMask() {
    const m = this.T.meta;
    const all = [...m.road, ...m.ascent, ...m.descent];
    const pad = 8, x0 = Math.min(...all.map((p) => p[0])) - pad, x1 = Math.max(...all.map((p) => p[0])) + pad;
    const z0 = Math.min(...all.map((p) => p[1])) - pad, z1 = Math.max(...all.map((p) => p[1])) + pad;
    const res = this.quality === "high" ? 7 : 4;  // px per world unit
    const W = Math.min(2048, Math.ceil((x1 - x0) * res)), H = Math.min(2048, Math.ceil((z1 - z0) * res));
    const sx = W / (x1 - x0), sz = H / (z1 - z0);
    const mk = () => { const c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d")!; g.fillStyle = "#000"; g.fillRect(0, 0, W, H); g.globalCompositeOperation = "lighten"; g.lineCap = "round"; g.lineJoin = "round"; return { c, g }; };
    const cov = mk(), prog = mk();
    const stroke = (g: CanvasRenderingContext2D, path: Path, width: number, color: (t: number) => string) => {
      g.lineWidth = width * sx;
      for (let i = 1; i < path.pts.length; i++) {
        g.strokeStyle = color(Math.max(1 / 255, path.lens[i] / path.length));
        g.beginPath(); g.moveTo((path.pts[i - 1][0] - x0) * sx, (path.pts[i - 1][1] - z0) * sz); g.lineTo((path.pts[i][0] - x0) * sx, (path.pts[i][1] - z0) * sz); g.stroke();
      }
    };
    // coverage: a ramp from 0 at the outside to 1 in the middle; the shader cuts it at 0.5 for a crisp edge
    const soft = (path: Path, width: number, ch: (v: number) => string) => {
      for (const [k, v] of [[1.9, 0.25], [1.45, 0.5], [1.0, 0.75], [0.55, 1]] as const) stroke(cov.g, path, width * k, () => ch(v));
    };
    soft(this.road, 0.8, (v) => `rgb(0,0,${Math.round(v * 255)})`);
    soft(this.descent, 0.36, (v) => `rgb(0,${Math.round(v * 255)},0)`);
    soft(this.ascent, 0.42, (v) => `rgb(${Math.round(v * 255)},0,0)`);
    // progress: drawn wider than the visible line so every visible pixel has a valid distance
    stroke(prog.g, this.descent, 1.6, (t) => `rgb(0,${Math.round(t * 255)},0)`);
    stroke(prog.g, this.ascent, 1.6, (t) => `rgb(${Math.round(t * 255)},0,0)`);
    const tex = (c: HTMLCanvasElement, linear: boolean) => {
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.flipY = false; t.generateMipmaps = false;
      t.minFilter = linear ? THREE.LinearFilter : THREE.NearestFilter; t.magFilter = linear ? THREE.LinearFilter : THREE.NearestFilter; return t;
    };
    this.terrainMat.uniforms.uRoute.value = tex(cov.c, true);
    this.terrainMat.uniforms.uRouteT.value = tex(prog.c, false);
    this.terrainMat.uniforms.uRouteRect.value.set(x0, z0, 1 / (x1 - x0), 1 / (z1 - z0));
  }

  /* ================================================================ sky & air */
  private buildSky() {
    this.skyMat = new THREE.ShaderMaterial({
      vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, side: THREE.BackSide, depthWrite: false,
      uniforms: { uZenith: { value: col("#000") }, uHorizon: { value: col("#000") }, uFog: { value: col("#000") }, uSun: { value: col("#fff") }, uSunDir: { value: v3() }, uGlow: { value: 1 } },
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 16), this.skyMat);
    this.sky.renderOrder = -2; this.scene.add(this.sky);
    const sp: number[] = []; const rnd = mulberry32(11);
    for (let i = 0; i < 2600; i++) { const u = rnd() * Math.PI * 2, y = Math.pow(rnd(), 0.7) * 0.98 + 0.02, r = Math.sqrt(1 - y * y); sp.push(Math.cos(u) * r * 1400, y * 1400, Math.sin(u) * r * 1400); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.Float32BufferAttribute(sp, 3));
    this.stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, transparent: true, depthWrite: false }));
    this.stars.renderOrder = -1; this.scene.add(this.stars);
  }

  private readonly labelNdc = new THREE.Vector3();

  private buildClouds(layers: number) {
    // a cloud belt at the top of the forest (~2,700 m): the jeep drives up through it onto the Shira Plateau
    [[this.toY(2700), 0.0032, 0.62], [this.toY(3350), 0.0026, 0.4]].slice(0, layers).forEach(([y, scale, op]) => {
      const m = new THREE.ShaderMaterial({
        vertexShader: CLOUD_VERT, fragmentShader: CLOUD_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide,
        uniforms: { uColor: { value: col("#fff") }, uFog: { value: col("#000") }, uTime: { value: 0 }, uOpacity: { value: op }, uScale: { value: scale }, uFogD: { value: 0.0014 }, uNoise: { value: this.noiseTex } },
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2600, 2600), m);
      mesh.rotation.x = -Math.PI / 2; mesh.position.set(-40, y, 30);
      this.clouds.push(m); this.scene.add(mesh);
    });
  }

  private litMat(hex: string, extra: Record<string, THREE.IUniform> = {}) {
    return new THREE.ShaderMaterial({
      vertexShader: INST_VERT, fragmentShader: INST_FRAG, defines: this.defines,
      uniforms: { ...this.U, uSway: { value: 0 }, uGlow: { value: 0 }, uGlowColor: { value: col("#000") }, uColor: { value: col(hex) }, ...extra },
    });
  }

  /* ================================================================ life on the mountain */
  private buildVegetation(hi: boolean) {
    const rnd = mulberry32(42);
    const caps = hi ? { tree: 14000, shrub: 4200, rock: 2600 } : { tree: 3200, shrub: 1100, rock: 700 };
    const { veg, meta } = this.T; const d = meta.domain;
    const vs = (2 * d.half) / (veg.n - 1);
    const vegAt = (x: number, z: number, ch: number) => {
      const ix = Math.round((x - (d.cx - d.half)) / vs), iz = Math.round((z - (d.cz - d.half)) / vs);
      if (ix < 0 || iz < 0 || ix >= veg.n || iz >= veg.n) return 0;
      return veg.data[(iz * veg.n + ix) * 4 + ch] / 255;
    };
    type Inst = { x: number; y: number; z: number; s: number; r: number; c: THREE.Color };
    const sets: Record<keyof typeof caps, Inst[]> = { tree: [], shrub: [], rock: [] };
    const near = (x: number, z: number) => this.trailCells.has(`${Math.floor(x / 3)},${Math.floor(z / 3)}`) || meta.camps.some((c) => (c.x - x) ** 2 + (c.z - z) ** 2 < 64);
    const tmp = new THREE.Color();
    for (let k = 0; k < 340000; k++) {
      const a = rnd() * Math.PI * 2, rr = Math.sqrt(rnd()) * 300;
      const x = Math.cos(a) * rr - 30, z = Math.sin(a) * rr + 40;
      const p = rnd(), f = vegAt(x, z, 0), sh = vegAt(x, z, 1), ro = vegAt(x, z, 2);
      if (p < f * 0.95 && sets.tree.length < caps.tree) {
        if (near(x, z)) continue;
        tmp.setHSL(0.27 + rnd() * 0.09, 0.42 + rnd() * 0.2, 0.09 + rnd() * 0.09);
        sets.tree.push({ x, y: this.ground(x, z) - 0.15, z, s: 0.75 + rnd() * 0.8, r: rnd() * 6.28, c: tmp.clone() });
      } else if (p < sh * 0.3 && sets.shrub.length < caps.shrub) {
        if (near(x, z)) continue;
        tmp.setHSL(rnd() < 0.15 ? 0.86 + rnd() * 0.04 : 0.15 + rnd() * 0.08, 0.16 + rnd() * 0.14, 0.17 + rnd() * 0.08);
        sets.shrub.push({ x, y: this.ground(x, z) - 0.1, z, s: 0.45 + rnd() * 0.55, r: rnd() * 6.28, c: tmp.clone() });
      } else if (p < ro * 0.18 && sets.rock.length < caps.rock) {
        if (near(x, z)) continue;
        tmp.setHSL(0.06 + rnd() * 0.04, 0.1 + rnd() * 0.1, 0.2 + rnd() * 0.14);
        sets.rock.push({ x, y: this.ground(x, z) - 0.15, z, s: 0.3 + rnd() * 0.65, r: rnd() * 6.28, c: tmp.clone() });
      }
    }
    const facet = (g: THREE.BufferGeometry) => { const n = g.toNonIndexed(); n.computeVertexNormals(); return n; };
    const add = (list: Inst[], geo: THREE.BufferGeometry, sway: number) => {
      if (!list.length) return;
      const mesh = new THREE.InstancedMesh(geo, this.litMat("#ffffff", { uSway: { value: this.reduced ? 0 : sway } }), list.length);
      const mm = new THREE.Matrix4(), q = new THREE.Quaternion(), s = v3();
      list.forEach((it, i) => { q.setFromAxisAngle(UP, it.r); s.set(it.s, it.s * (0.85 + (i % 7) * 0.05), it.s); mm.compose(v3(it.x, it.y, it.z), q, s); mesh.setMatrixAt(i, mm); mesh.setColorAt(i, it.c); });
      mesh.computeBoundingSphere();
      this.scene.add(mesh);
    };
    add(sets.tree, facet(new THREE.ConeGeometry(0.85, 3.3, 6).translate(0, 1.65, 0)), 0.05);
    add(sets.shrub, facet(new THREE.IcosahedronGeometry(0.6, 0).scale(0.8, 1.6, 0.8).translate(0, 0.7, 0)), 0.02);
    add(sets.rock, facet(new THREE.DodecahedronGeometry(0.75, 0).scale(1.2, 0.55, 1)), 0);
  }

  private buildTents() {
    const rnd = mulberry32(7);
    const colors = ["#f2c14e", "#e8783a", "#3f8f5a", "#3a6ea5", "#d9d2c0"].map(col);
    const counts: Record<string, number> = { shira1: 9, shira2: 10, barranco: 11, karanga: 8, barafu: 12, millennium: 10 };
    const list: { x: number; z: number; r: number; c: THREE.Color; s: number }[] = [];
    for (const c of this.T.meta.camps) {
      const want = counts[c.id] ?? 0;
      for (let i = 0, tries = 0; i < want && tries < 300; tries++) {
        const a = rnd() * 6.28, d = 2.4 + rnd() * 4.2, x = c.x + Math.cos(a) * d, z = c.z + Math.sin(a) * d;
        if (this.trailCells.has(`${Math.floor(x / 3)},${Math.floor(z / 3)}`) && d < 5.5) continue;
        if (list.some((t) => (t.x - x) ** 2 + (t.z - z) ** 2 < 2.6)) continue;
        list.push({ x, z, r: rnd() * 6.28, c: colors[Math.floor(rnd() * colors.length)], s: 0.9 + rnd() * 0.35 }); i++;
      }
    }
    const g = new THREE.ConeGeometry(0.85, 1.05, 4).translate(0, 0.5, 0).toNonIndexed(); g.computeVertexNormals();
    this.tentMat = this.litMat("#ffffff", { uGlowColor: { value: col("#ffb35c") } });
    const mesh = new THREE.InstancedMesh(g, this.tentMat, Math.max(1, list.length));
    const mm = new THREE.Matrix4(), q = new THREE.Quaternion();
    list.forEach((t, i) => { q.setFromAxisAngle(UP, t.r); mm.compose(v3(t.x, this.ground(t.x, t.z) - 0.05, t.z), q, v3(t.s, t.s, t.s * 1.3)); mesh.setMatrixAt(i, mm); mesh.setColorAt(i, t.c); });
    mesh.count = list.length;
    mesh.computeBoundingSphere();
    this.scene.add(mesh);
  }

  /** Lava Tower: the ~90 m volcanic plug the route passes on day 3, set just off the trail. */
  private buildLandmarks() {
    const c = this.camp("lava"), h = this.ascent.heading(this.ascent.nearest(c.x, c.z));
    const side = v3().crossVectors(h, UP).normalize();
    const x = c.x + side.x * 6, z = c.z + side.z * 6;
    const g = new THREE.DodecahedronGeometry(1, 0).toNonIndexed(); g.computeVertexNormals();
    const rock = this.litMat("#4a3f38");
    for (const [dx, dz, sx, sy, sz] of [[0, 0, 2.6, 6.5, 2.3], [1.2, 0.8, 1.6, 4.2, 1.5], [-1, -0.6, 1.5, 3.2, 1.4]]) {
      const m = new THREE.Mesh(g, rock);
      const base = Math.min(this.ground(x + dx - sx, z + dz), this.ground(x + dx + sx, z + dz), this.ground(x + dx, z + dz - sz), this.ground(x + dx, z + dz + sz));
      m.position.set(x + dx, base + sy * 0.45, z + dz); m.scale.set(sx, sy, sz); m.rotation.y = dx;
      this.scene.add(m);
    }
  }

  private buildCampMarkers() {
    const glowTex = makeGlowTexture();
    for (const c of this.T.meta.camps) {
      if (c.id === "londorossi") continue;
      const y = this.ground(c.x, c.z);
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: c.id === "uhuru" ? 0xffe2a0 : 0xf2c46d, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      s.position.set(c.x, y + 1.6, c.z); s.scale.setScalar(5);
      this.glows.push(s); this.scene.add(s);
      this.scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([v3(c.x, y, c.z), v3(c.x, y + 4, c.z)]), new THREE.LineBasicMaterial({ color: 0xf3efe6, transparent: true, opacity: 0.8 })));
    }
    if (this.mobile) return;
    document.fonts?.ready.then(() => {
      if (this.disposed) return;
      for (const c of this.T.meta.camps) { const s = makeLabel(c.label); s.position.set(c.x, this.ground(c.x, c.z) + 7.5, c.z); this.labels.set(c.id, s); this.scene.add(s); }
    });
  }

  private buildActors() {
    const box = (w: number, h: number, d: number) => { const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(); g.computeVertexNormals(); return g; };
    const jeep = new THREE.Group();
    const khaki = this.litMat("#bd9540", { uGlow: { value: 0.14 }, uGlowColor: { value: col("#ffb552") } }), dark = this.litMat("#1d2530"), tire = this.litMat("#202020"), rack = this.litMat("#3b3b36"), light = this.litMat("#fff2c4", { uGlow: { value: 0.6 }, uGlowColor: { value: col("#ffe9b0") } });
    const body = new THREE.Mesh(box(1.25, 0.6, 2.5), khaki); body.position.y = 0.72;
    const cabin = new THREE.Mesh(box(1.18, 0.55, 1.35), khaki); cabin.position.set(0, 1.28, -0.35);
    const glass = new THREE.Mesh(box(1.2, 0.36, 1.37), dark); glass.position.set(0, 1.32, -0.35);
    const roof = new THREE.Mesh(box(1.25, 0.08, 1.5), rack); roof.position.set(0, 1.6, -0.35);
    const spare = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.18, 10).rotateX(Math.PI / 2), tire); spare.position.set(0, 0.9, -1.36);
    const l1 = new THREE.Mesh(box(0.22, 0.14, 0.05), light); l1.position.set(0.42, 0.82, 1.26);
    const l2 = l1.clone(); l2.position.x = -0.42;
    const tail = this.litMat("#e94722", { uGlow: {value: 1}, uGlowColor: {value: col("#ff3717")} });
    for (const x of [-0.49, 0.49]) {
      const lamp = new THREE.Mesh(box(0.18, 0.13, 0.06), tail);
      lamp.position.set(x, 0.78, -1.26);
      jeep.add(lamp);
    }
    jeep.add(body, cabin, glass, roof, spare, l1, l2);
    for (const [x, z] of [[0.62, 0.85], [-0.62, 0.85], [0.62, -0.8], [-0.62, -0.8]]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 10).rotateZ(Math.PI / 2), tire); w.position.set(x, 0.34, z); this.wheels.push(w); jeep.add(w);
    }
    jeep.scale.setScalar(1.5); this.jeep = jeep; this.scene.add(jeep);

    const hiker = new THREE.Group();
    const jacket = this.litMat("#d9542b"), pants = this.litMat("#2c3340"), skin = this.litMat("#d9a77e"), pack = this.litMat("#e56b31", { uGlow: { value: 0.25 }, uGlowColor: { value: col("#ff832e") } }), hat = this.litMat("#f2c46d"), poleM = this.litMat("#bfc4c9");
    const torso = new THREE.Mesh(box(0.46, 0.62, 0.3), jacket); torso.position.y = 1.08;
    const bag = new THREE.Mesh(box(0.42, 0.62, 0.26), pack); bag.position.set(0, 1.14, -0.27);
    const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.46, 8).rotateZ(Math.PI / 2), hat); roll.position.set(0, 1.5, -0.27);
    const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.17, 1), skin); head.position.y = 1.55;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.19, 0.14, 7), hat); cap.position.y = 1.69;
    hiker.add(torso, bag, roll, head, cap);
    for (const x of [0.12, -0.12]) { const hip = new THREE.Group(); hip.position.set(x, 0.78, 0); const leg = new THREE.Mesh(box(0.15, 0.78, 0.17), pants); leg.position.y = -0.39; hip.add(leg); this.legs.push(hip); hiker.add(hip); }
    for (const x of [0.3, -0.3]) {
      const sh = new THREE.Group(); sh.position.set(x, 1.33, 0);
      const arm = new THREE.Mesh(box(0.11, 0.56, 0.13), jacket); arm.position.y = -0.28; sh.add(arm);
      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.1, 5), poleM); stick.position.set(0, -0.75, 0.12); stick.rotation.x = 0.25; sh.add(stick);
      this.arms.push(sh); hiker.add(sh);
    }
    this.headlamp = new THREE.Sprite(new THREE.SpriteMaterial({ map: makeGlowTexture(), color: 0xfff3c4, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
    this.headlamp.position.set(0, 1.62, 0.22); this.headlamp.scale.setScalar(1.4); hiker.add(this.headlamp);
    hiker.scale.setScalar(1.35); this.hiker = hiker; this.scene.add(hiker);
  }

  private buildParticles() {
    const n = 1400, pos = new Float32Array(n * 3), seed = new Float32Array(n), rnd = mulberry32(3);
    for (let i = 0; i < n; i++) { pos[i * 3] = rnd(); pos[i * 3 + 1] = rnd(); pos[i * 3 + 2] = rnd(); seed[i] = rnd(); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
    this.particles = new THREE.ShaderMaterial({ vertexShader: PART_VERT, fragmentShader: PART_FRAG, transparent: true, depthWrite: false,
      uniforms: { uTime: { value: 0 }, uSize: { value: 2 }, uBox: { value: 70 }, uFall: { value: 1 }, uCam: { value: v3() }, uColor: { value: col("#fff") }, uOpacity: { value: 0 } } });
    const pts = new THREE.Points(g, this.particles); pts.frustumCulled = false; this.partPoints = pts; this.scene.add(pts);
  }

  private buildFixedPoses() {
    const L = this.camp("londorossi"), U = this.camp("uhuru"), M = this.T.meta.mawenzi;
    const uy = this.ground(U.x, U.z);
    // opening: from the western foothills, Kibo rising over the Shira shoulder, Londorossi below
    this.opening = { pos: v3(L.x - 75, this.ground(L.x, L.z) + 36, L.z + 75), target: v3(-30, uy - 12, -5) };
    // summit at sunrise: just west of Uhuru looking east past the crater toward Mawenzi
    const east = v3(M.x - U.x, 0, M.z - U.z).normalize();
    this.summitPose = { pos: v3(U.x, uy, U.z).addScaledVector(east, -16).add(v3(0, 7, 4)), target: v3(M.x, this.ground(M.x, M.z) + 4, M.z) };
  }

  /* ================================================================ runtime */
  /**
   * Framing: whatever the camera looks at (the hiker, the jeep, a camp) lands in the part of the screen
   * that text never covers: right of the content column and in the upper half on desktop, the upper third on phones.
   */
  paused = false;
  resize = () => {
    const box = this.renderer.domElement.parentElement;
    const w = box?.clientWidth || window.innerWidth, h = box?.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    const desk = w > 960;
    const panelRight = desk ? 108 + Math.min(1000, w * 0.58) : 0;      // matches the CSS width of the camp panels
    const cx = desk ? Math.min(0.84, (panelRight + w) / 2 / w) : 0.5;     // horizontal focus (0..1 from the left)
    const cy = desk || box?.classList.contains("terrain") ? 0.42 : 0.3;                                         // vertical focus (0..1 from the top)
    const sx = Math.max(0, (2 * cx - 1) * w), sy = Math.max(0, (1 - 2 * cy) * h);
    this.camera.setViewOffset(w + sx, h + sy, 0, sy, w, h);
    this.camera.updateProjectionMatrix();
  };

  private onVis = () => {
    if (document.hidden) { this.running = false; cancelAnimationFrame(this.raf); }
    else if (!this.running && !this.disposed) { this.running = true; this.clock.getDelta(); this.loop(); }
  };

  private applyLight(s: number) {
    const i = Math.min(Math.floor(s), STOP_COUNT - 2), f = ease(Math.min(1, s - i));
    const A = STOPS[i], B = STOPS[i + 1], a = PO[A.preset], b = PO[B.preset];
    const n = (x: number, y: number) => lerp(x, y, f);
    const U = this.U, t = this.terrainMat.uniforms, sk = this.skyMat.uniforms;
    const night = n(a.stars, b.stars), sunI = n(a.sunI, b.sunI), ambI = n(a.ambI, b.ambI), fogD = n(a.fogD, b.fogD);
    const sunDir = (U.uSunDir.value as THREE.Vector3).lerpVectors(a.sunDir, b.sunDir, f).normalize();
    (U.uSun.value as THREE.Color).lerpColors(a.sun, b.sun, f).multiplyScalar(sunI);
    (U.uAmbSky.value as THREE.Color).lerpColors(a.ambSky, b.ambSky, f).multiplyScalar(ambI);
    (U.uAmbGround.value as THREE.Color).lerpColors(a.ambGround, b.ambGround, f).multiplyScalar(ambI);
    const fog = (U.uFog.value as THREE.Color).lerpColors(a.fog, b.fog, f);
    U.uFogD.value = fogD;
    U.uShadow.value = Math.max(0, Math.min(1, sunDir.y * 2.5)) * (1 - night);
    t.uAccent.value.lerpColors(ACCENT[i], ACCENT[i + 1], f); t.uNight.value = night;
    const band = f > 0.5 ? B.band : A.band; t.uBand.value.set(band[0], band[1]);
    sk.uZenith.value.lerpColors(a.zenith, b.zenith, f); sk.uHorizon.value.lerpColors(a.horizon, b.horizon, f); sk.uFog.value.copy(fog);
    sk.uSun.value.copy(U.uSun.value); sk.uSunDir.value.copy(sunDir); sk.uGlow.value = n(a.glow, b.glow);
    (this.stars.material as THREE.PointsMaterial).opacity = night;
    this.stars.visible = night > 0.01;
    T.a.lerpColors(a.cloud, b.cloud, f);
    for (const m of this.clouds) { m.uniforms.uColor.value.copy(T.a); m.uniforms.uFog.value.copy(fog); m.uniforms.uFogD.value = fogD; }
    this.tentMat.uniforms.uGlow.value = night * 0.55;
    (this.headlamp.material as THREE.SpriteMaterial).opacity = Math.min(1, night * 1.3);
    if (this.particles) {
      const snow = Math.max(0, 1 - Math.abs(s - 4.6) / 1.3), motes = Math.max(0, Math.min(1, s - 5.5)) * 0.45;
      const p = this.particles.uniforms, op = Math.max(snow * 0.9, motes);
      p.uOpacity.value = op; p.uFall.value = 0.15 + snow * 1.6; p.uSize.value = 1.4 + snow * 0.8;
      p.uColor.value.copy(snow > motes ? SNOW : MOTES);
      this.partPoints!.visible = op > 0.01;   // skip the draw entirely when invisible
    }
    this.renderer.setClearColor(fog);
    return STOPS[Math.round(s)].labels;
  }

  /** Place the jeep / hiker for scroll position s. */
  private placeActors(s: number, dt: number) {
    const R = this.road.length;
    let x: number, z: number, d: number, hd: THREE.Vector3, onDescent = false;
    if (s <= 5) { d = table([0, 0.55, 1, 2, 3, 4, 5], this.stopDist, s); [x, z] = this.journey.at(d); hd = this.journey.heading(d); }
    else { d = table([5, 6, 7, 8, 9], this.descStops, s); [x, z] = this.descent.at(d); hd = this.descent.heading(d); onDescent = true; }
    this.heading.lerp(hd, 1 - Math.pow(0.02, dt)).normalize();
    const driving = !onDescent && d < R - 0.5;
    // jeep: drives the road, then waits at the Morum Barrier drop-off; pitches with the road
    const jd = driving ? d : R, [jx, jz] = this.road.at(jd), jh = this.road.heading(Math.min(jd, R - 3));
    const front = this.road.at(Math.min(R, jd + 1.6)), back = this.road.at(Math.max(0, jd - 1.6));
    const fy = this.ground(front[0], front[1]), by = this.ground(back[0], back[1]);
    this.jeep.position.set(jx, Math.max((fy + by) / 2, this.ground(jx, jz)), jz);
    this.jeep.lookAt(jx + jh.x, this.jeep.position.y + (fy - by) / 3.2, jz + jh.z);
    this.wheels.forEach((w) => (w.rotation.x = jd * 1.2));
    // hiker: takes over at the gate; legs, arms and poles swing while you scroll
    this.hiker.visible = !driving;
    const y = this.ground(x, z);
    if (!driving) {
      this.hiker.position.set(x, y, z);
      this.hiker.lookAt(x + this.heading.x, y, z + this.heading.z);
      const moved = Math.abs(d - this.walk.lastD);
      this.walk.phase += moved * 1.7;
      this.walk.amp = lerp(this.walk.amp, Math.min(1, moved / Math.max(dt, 1e-3) / 4), Math.min(1, dt * 8));
      const sw = Math.sin(this.walk.phase) * 0.6 * this.walk.amp;
      this.legs[0].rotation.x = sw; this.legs[1].rotation.x = -sw;
      this.arms[0].rotation.x = -sw * 0.8; this.arms[1].rotation.x = sw * 0.8;
    }
    this.walk.lastD = d;
    this.terrainMat.uniforms.uAsc.value = onDescent ? 1 : Math.max(0, (d - R) / this.ascent.length);
    this.terrainMat.uniforms.uDesc.value = onDescent ? d / this.descent.length : 0;
    this.terrainMat.uniforms.uHiker.value.set(x, y, z);
    // 0 on the open road → 1 once walking: blends the camera framing across the drop-off instead of cutting
    const walkW = onDescent ? 1 : sstep(R - 8, R + 1, d);
    return { actor: driving ? this.jeep.position.clone() : v3(x, y, z), driving, walkW };
  }

  private rigPose(actor: THREE.Vector3, r: Rig): Pose {
    const yaw = Math.atan2(this.heading.x, this.heading.z) + r.yaw;
    return {
      pos: actor.clone().add(v3(Math.sin(yaw) * r.dist, r.height, Math.cos(yaw) * r.dist)),
      target: actor.clone().addScaledVector(this.heading, r.ahead).add(v3(0, r.lift, 0)),
    };
  }

  /** Lift the camera so the view line to the target never passes through a hillside. */
  private clearance(pos: THREE.Vector3, target: THREE.Vector3) {
    let lift = 0;
    for (let i = 0; i <= 7; i++) {
      const f = i / 8, x = lerp(pos.x, target.x, f), z = lerp(pos.z, target.z, f), y = lerp(pos.y, target.y, f);
      const need = this.ground(x, z) + 1.8 - y;
      if (need > 0) lift = Math.max(lift, need / Math.max(0.15, 1 - f));
    }
    pos.y += Math.min(lift, 40);
    pos.y = Math.max(pos.y, this.ground(pos.x, pos.z) + 2.5);
  }

  private loop = () => {
    if (!this.running) return;
    this.raf = requestAnimationFrame(this.loop);
    if (this.paused) return;
    const now = performance.now();
    // Frame pacing: full speed while you scroll or move the mouse; a gentle idle rate otherwise
    // (enough for drifting clouds and swaying trees). Lite mode caps at ~30 fps.
    const lite = this.quality === "low";
    const gap = this.idle ? (lite ? 1000 / 12 : 1000 / 24) : lite ? 1000 / 31 : 0;
    if (now - this.perf.lastRender < gap) return;
    this.perf.lastRender = now;
    const dt = Math.min(this.clock.getDelta(), 0.1);
    const time = this.reduced ? 0 : this.clock.elapsedTime;
    this.adaptResolution(dt);

    // one smoothed scroll value drives actors, lighting and camera together
    this.sS = this.reduced ? this.stop : lerp(this.sS, this.stop, 1 - Math.pow(0.003, dt));
    const s = this.sS;
    const { actor, walkW } = this.placeActors(s, dt);

    let pose: Pose;
    if (s <= 5) {
      const follow: Rig = {
        yaw: angLerp(DRIVE.yaw, CHASE.yaw, walkW), dist: lerp(DRIVE.dist, CHASE.dist, walkW), height: lerp(DRIVE.height, CHASE.height, walkW),
        ahead: lerp(DRIVE.ahead, CHASE.ahead, walkW), lift: lerp(DRIVE.lift, CHASE.lift, walkW),
      };
      const n = Math.round(s), dist = Math.abs(s - n);
      if (n === 0) {
        const w = 1 - sstep(0.03, 0.4, s), chase = this.rigPose(actor, follow);
        pose = { pos: chase.pos.lerp(this.opening.pos, w), target: chase.target.lerp(this.opening.target, w) };
      } else if (n === 5) {
        const w = 1 - sstep(0.05, 0.5, dist), chase = this.rigPose(actor, CHASE);
        pose = { pos: chase.pos.lerp(this.summitPose.pos, w), target: chase.target.lerp(this.summitPose.target, w) };
      } else {
        // orbit around the hiker between the follow rig and the camp's scenic rig (never a straight swing through them)
        const r = STOPS[n].rig ?? follow, w = STOPS[n].rig ? 1 - sstep(0.08, 0.45, dist) : 0;
        pose = this.rigPose(actor, {
          yaw: angLerp(follow.yaw, r.yaw, w), dist: lerp(follow.dist, r.dist, w), height: lerp(follow.height, r.height, w),
          ahead: lerp(follow.ahead, r.ahead, w), lift: lerp(follow.lift, r.lift, w),
        });
      }
    } else {
      // after the summit: pull back to reveal the whole mountain, then follow the descent around it.
      // The camera stays on the hiker's side of the mountain (it used to spin with time, and after a
      // few minutes on the page the hiker was hidden behind the peak), with only a gentle sway.
      const center = v3(0, this.toY(3600), 40);
      const r = Math.hypot(actor.x - center.x, actor.z - center.z);
      const toward = sstep(10, 40, r); // the hiker's direction is only meaningful once off the summit
      const sway = this.reduced ? 0 : Math.sin(time * 0.06) * 0.12;
      const ang = angLerp(0.55 + (s - 6) * 0.5, Math.atan2(actor.z - center.z, actor.x - center.x) + 0.2, toward) + sway;
      const orbit = { pos: v3(Math.cos(ang) * 300, 175 - (s - 6) * 22, Math.sin(ang) * 300 + 40), target: center.clone().lerp(actor, 0.55 * toward) };
      const t = sstep(5.05, 5.9, s);
      pose = { pos: this.summitPose.pos.clone().lerp(orbit.pos, t), target: this.summitPose.target.clone().lerp(orbit.target, t) };
    }
    this.clearance(pose.pos, pose.target);
    if (!this.camInit || this.reduced) { this.camPos.copy(pose.pos); this.camTarget.copy(pose.target); this.camInit = true; }
    const k = 1 - Math.pow(0.0008, dt); // damped, so clearance lifts and rig changes never pop
    this.camPos.lerp(pose.pos, k); this.camTarget.lerp(pose.target, k);

    this.pointerS.lerp(this.pointer, 1 - Math.pow(0.02, dt));
    const fwd = this.camTarget.clone().sub(this.camPos).normalize(), right = v3().crossVectors(fwd, UP).normalize();
    const reach = Math.min(this.camPos.distanceTo(this.camTarget), 60);
    this.camera.position.copy(this.camPos).addScaledVector(right, this.pointerS.x * reach * 0.05).add(v3(0, -this.pointerS.y * reach * 0.025, 0));
    this.camera.position.y = Math.max(this.camera.position.y, this.ground(this.camera.position.x, this.camera.position.z) + 2.2);
    this.camera.lookAt(this.camTarget);

    const labels = this.applyLight(s);
    this.U.uTime.value = time;
    this.clouds.forEach((m) => (m.uniforms.uTime.value = time));
    if (this.particles) { this.particles.uniforms.uTime.value = time; this.particles.uniforms.uCam.value.copy(this.camera.position); }
    this.glows.forEach((g, n) => g.scale.setScalar(4.6 + Math.sin(time * 2 + n) * 0.6));
    // Fixed-size billboards need enough room for the whole name and altitude.
    this.camera.updateMatrixWorld();
    this.labels.forEach((l, id) => {
      const m = l.material as THREE.SpriteMaterial;
      const p = this.labelNdc.copy(l.position).project(this.camera);
      const halfWidth = l.scale.x * this.camera.projectionMatrix.elements[0] / 2;
      const fits = Math.abs(p.x) + halfWidth < .985 && p.y < .78 && p.y > -.94;
      const target = fits && labels.includes(id) ? 1 : 0;
      m.opacity += (target - m.opacity) * Math.min(1, dt * 6);
      l.visible = m.opacity > .02;
    });
    this.sky.position.copy(this.camera.position); this.stars.position.copy(this.camera.position);

    // live altimeter + trail map, ~10 updates a second (the page doesn't need more)
    const ft = Math.round(this.toM(actor.y) * 3.28084);
    const uiDue = now - this.lastUi > 100;
    if (uiDue) this.lastUi = now;
    if (uiDue && ft !== this.lastAlt) { this.lastAlt = ft; this.onAltitude?.(ft); }
    const u = this.terrainMat.uniforms, lp = this.lastPos;
    if (uiDue && Math.abs(actor.x - lp.x) + Math.abs(actor.z - lp.z) > 0.6 || Math.abs(u.uAsc.value - lp.asc) > 0.004 || Math.abs(u.uDesc.value - lp.desc) > 0.004) {
      lp.x = actor.x; lp.z = actor.z; lp.asc = u.uAsc.value; lp.desc = u.uDesc.value;
      this.onPosition?.({ ...lp });
    }

    // idle when the scroll has settled, the camera has stopped and the pointer is still
    this.idle = Math.abs(this.stop - this.sS) < 5e-4 && this.camera.position.distanceToSquared(this.lastCam) < 1e-4 && this.pointerS.distanceToSquared(this.lastPtr) < 1e-6;
    this.lastCam.copy(this.camera.position); this.lastPtr.copy(this.pointerS);

    this.renderer.render(this.scene, this.camera);
    if (this.onFirstFrame) { const cb = this.onFirstFrame; this.onFirstFrame = undefined; cb(); }
  };

  /** Dynamic resolution: trade a little sharpness for a steady frame rate; ask for Trek mode only if that's not enough. */
  private adaptResolution(dt: number) {
    const p = this.perf;
    p.warm += dt; if (p.warm < 1.2) return;
    // Only judge speed over frames that are actually animating. Idle frames run at a deliberately
    // low rate, and a window mixing them with the first moving frames looked "slow", so the
    // resolution dropped (a resize hitch) right as a drive or scroll began.
    if (this.idle || this.motion) { p.t = 0; p.frames = 0; return; }
    p.t += dt; p.frames++;
    if (p.t < 1) return;
    const fps = p.frames / p.t; p.t = 0; p.frames = 0;
    const hi = this.quality === "high", floor = hi ? 0.75 : 0.65, want = hi ? 45 : 26, good = hi ? 58 : 30;
    if (fps < want && p.ratio > floor) { p.ratio = Math.max(floor, p.ratio - 0.15); this.renderer.setPixelRatio(p.ratio); this.resize(); }
    else if (fps >= good && p.ratio < p.maxRatio) { p.ratio = Math.min(p.maxRatio, p.ratio + 0.1); this.renderer.setPixelRatio(p.ratio); this.resize(); }
    if (hi && fps < 24 && p.ratio <= floor && !p.slowSent) { p.slowSent = true; this.onSlow?.(); }
  }

  dispose() {
    this.disposed = true; this.running = false;
    cancelAnimationFrame(this.raf);
    window.removeEventListener("resize", this.resize);
    document.removeEventListener("visibilitychange", this.onVis);
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh; m.geometry?.dispose();
      const mat = m.material as THREE.Material | THREE.Material[] | undefined;
      (Array.isArray(mat) ? mat : mat ? [mat] : []).forEach((x) => { (x as THREE.SpriteMaterial).map?.dispose(); x.dispose(); });
    });
    this.terrainMat.uniforms.uSat.value?.dispose(); this.terrainMat.uniforms.uRoute.value?.dispose(); this.terrainMat.uniforms.uRouteT.value?.dispose(); this.noiseTex.dispose();
    this.renderer.dispose(); this.renderer.forceContextLoss();
  }
}

function makeGlowTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const g = c.getContext("2d")!; const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, "rgba(255,255,255,1)"); grd.addColorStop(0.25, "rgba(255,230,170,0.7)"); grd.addColorStop(1, "rgba(255,200,120,0)");
  g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

function makeLabel(text: string) {
  const c = document.createElement("canvas"); const g = c.getContext("2d")!;
  const font = "700 30px 'JetBrains Mono', ui-monospace, monospace";
  g.font = font; const w = Math.ceil(g.measureText(text).width) + 36;
  c.width = w; c.height = 56; g.font = font;
  g.fillStyle = "rgba(10,14,28,0.8)"; g.beginPath(); g.roundRect(0, 0, w, 56, 12); g.fill();
  g.strokeStyle = "rgba(242,196,109,0.75)"; g.lineWidth = 2; g.stroke();
  g.fillStyle = "#f3efe6"; g.textBaseline = "middle"; g.fillText(text, 18, 30);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false, depthTest: true, sizeAttenuation: false }));
  const hgt = 0.03; s.scale.set((hgt * w) / 56, hgt, 1); s.renderOrder = 5;
  return s;
}
