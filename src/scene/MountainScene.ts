import * as THREE from "three";
import { ASCENT, CAMPS, DESCENT, MAWENZI, MERU, RIM, ROAD, VEX, camp, heightAt, noise } from "./terrain";

export type Quality = "high" | "low";

/* ------------------------------------------------------------------ */
/*  Light & sky presets. The page follows the real Lemosho timeline:  */
/*  afternoon on the Shira Plateau, sunset over Mount Meru, summit    */
/*  night from Barafu, sunrise on Uhuru, then a bright descent.       */
/* ------------------------------------------------------------------ */
interface Preset {
  zenith: string; horizon: string; sunDir: [number, number, number]; sun: string; sunI: number;
  ambSky: string; ambGround: string; ambI: number; fog: string; fogD: number; stars: number; cloud: string; glow: number;
}
const P: Record<string, Preset> = {
  afternoon: { zenith: "#3a5f9c", horizon: "#f0c49a", sunDir: [-0.75, 0.3, 0.35], sun: "#ffd8a8", sunI: 1.15, ambSky: "#8c9ec8", ambGround: "#4a3a2a", ambI: 0.62, fog: "#c4a690", fogD: 0.0014, stars: 0, cloud: "#fff1e2", glow: 0.6 },
  dusk:      { zenith: "#1a2350", horizon: "#e48a5e", sunDir: [-0.85, 0.06, 0.25], sun: "#ffb27c", sunI: 1.15, ambSky: "#7484b8", ambGround: "#3a2a20", ambI: 0.7, fog: "#8c6474", fogD: 0.0016, stars: 0.15, cloud: "#f1b494", glow: 1.2 },
  blue:      { zenith: "#0d1537", horizon: "#46497a", sunDir: [-0.9, -0.02, 0.3], sun: "#9a96d8", sunI: 0.8, ambSky: "#5a6aa6", ambGround: "#1c1c2c", ambI: 0.8, fog: "#2e3463", fogD: 0.002, stars: 0.6, cloud: "#7a7cab", glow: 0.4 },
  night:     { zenith: "#050914", horizon: "#141c3e", sunDir: [0.3, 0.65, 0.5], sun: "#a3b2d4", sunI: 0.72, ambSky: "#323c62", ambGround: "#131624", ambI: 0.8, fog: "#121a3a", fogD: 0.0019, stars: 1, cloud: "#46507a", glow: 0 },
  sunrise:   { zenith: "#26386f", horizon: "#ff9c5c", sunDir: [0.72, 0.07, -0.7], sun: "#ffc68c", sunI: 1.3, ambSky: "#6e7cae", ambGround: "#3a2a24", ambI: 0.55, fog: "#d88f7c", fogD: 0.0017, stars: 0.05, cloud: "#ffd2b4", glow: 1.4 },
  day:       { zenith: "#3c6eb0", horizon: "#cfe0ec", sunDir: [0.45, 0.65, 0.35], sun: "#fff1d8", sunI: 1.05, ambSky: "#8eaad0", ambGround: "#4a4030", ambI: 0.62, fog: "#b9cede", fogD: 0.0014, stars: 0, cloud: "#ffffff", glow: 0.3 },
  golden:    { zenith: "#4a72a6", horizon: "#f2c18e", sunDir: [-0.6, 0.25, 0.5], sun: "#ffd9a8", sunI: 1.15, ambSky: "#90a6c8", ambGround: "#4a3a2a", ambI: 0.62, fog: "#d8bc9e", fogD: 0.0014, stars: 0, cloud: "#fff0dc", glow: 0.8 },
};

interface Stop { preset: string; accent: string; band: [number, number]; labels: string[] }
const STOPS: Stop[] = [
  { preset: "afternoon", accent: "#e7c77a", band: [-99, -98], labels: ["uhuru"] },          // 0 Londorossi Gate (jeep)
  { preset: "afternoon", accent: "#93d6a4", band: [26, 33], labels: ["shira1"] },           // 1 Shira 1
  { preset: "dusk", accent: "#cfb0e0", band: [26, 34], labels: ["shira2"] },                // 2 Shira 2 (Meru sunset)
  { preset: "blue", accent: "#e3ad72", band: [33, 46], labels: ["lava", "barranco"] },      // 3 Lava Tower → Barranco
  { preset: "night", accent: "#a9d2f0", band: [40, 50], labels: ["karanga", "barafu"] },    // 4 Barafu (summit night)
  { preset: "sunrise", accent: "#f2c46d", band: [52, 70], labels: ["uhuru", "stella"] },    // 5 Uhuru at sunrise
  { preset: "day", accent: "#f2a65a", band: [18, 34], labels: ["millennium", "uhuru"] },    // 6 descent: Millennium
  { preset: "day", accent: "#e7c77a", band: [10, 22], labels: ["uhuru"] },                  // 7 Mweka trail
  { preset: "day", accent: "#a9d2f0", band: [10, 22], labels: ["mweka"] },                  // 8 rainforest
  { preset: "golden", accent: "#e7c77a", band: [-2, 10], labels: ["mweka", "uhuru"] },      // 9 Mweka Gate
];
export const STOP_COUNT = STOPS.length;

/* ------------------------------------------------------------------ */
const GLSL_NOISE = /* glsl */ `
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.0-2.0*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),u.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),u.x), u.y); }
float fbm(vec2 p){ float s=0.0, a=0.5; for(int i=0;i<5;i++){ s+=a*vnoise(p); p*=2.03; a*=0.5; } return s; }
`;
// Shared lighting: terrain, trees, rocks, tents, the jeep and the hiker all read the same uniforms.
const GLSL_SHADE = /* glsl */ `
uniform vec3 uSunDir, uSun, uAmbSky, uAmbGround, uFog;
uniform float uFogD, uTime, uShadow;
${GLSL_NOISE}
vec3 shade(vec3 col, vec3 n, vec3 w){
  float diff = max(dot(n, normalize(uSunDir)), 0.0);
#ifdef CLOUD_SHADOWS
  vec2 p = w.xz*0.0045 + vec2(uTime*0.006, uTime*0.0025);
  float cs = smoothstep(0.5, 0.78, fbm(p + fbm(p*1.7)*0.6));
  diff *= 1.0 - cs*0.6*uShadow;
#endif
  vec3 amb = mix(uAmbGround, uAmbSky, n.y*0.5+0.5);
  return col*(amb + uSun*diff);
}
vec3 fogged(vec3 c, vec3 w){ float d = length(w - cameraPosition); float f = 1.0 - exp(-pow(d*uFogD, 2.0)); return mix(c, uFog, clamp(f,0.0,1.0)); }
`;

const TERRAIN_VERT = /* glsl */ `
varying float vH; varying vec3 vN; varying vec3 vW;
void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; vH = position.y;
  vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`;

const TERRAIN_FRAG = /* glsl */ `
uniform vec3 uAccent; uniform float uBandMin, uBandMax;
varying float vH; varying vec3 vN; varying vec3 vW;
${GLSL_SHADE}
void main(){
  vec3 n = normalize(vN); float h = vH / ${VEX.toFixed(2)}; // zone thresholds are in un-exaggerated units
  float nz = vnoise(vW.xz*0.15)*0.6 + vnoise(vW.xz*0.6)*0.4;
  float slope = 1.0 - n.y; float j = (nz-0.5)*2.0;
  vec3 field = mix(vec3(0.31,0.38,0.17), vec3(0.47,0.43,0.22), step(0.5, hash(floor(vW.xz*0.09))));
  vec3 forest = vec3(0.08,0.2,0.1)*(0.75+0.5*nz);
  vec3 moor = mix(vec3(0.4,0.39,0.22), vec3(0.37,0.3,0.36), nz);
  vec3 desert = mix(vec3(0.45,0.36,0.28), vec3(0.31,0.28,0.26), nz);
  vec3 scree = vec3(0.5,0.48,0.46)*(0.85+0.3*nz);
  vec3 col = field;
  col = mix(col, forest, smoothstep(9.0,11.5,h+j));
  col = mix(col, moor,   smoothstep(21.0,23.5,h+j));
  col = mix(col, desert, smoothstep(34.0,36.5,h+j*1.5));
  col = mix(col, scree,  smoothstep(45.0,47.5,h+j*1.5));
  col = mix(col, vec3(0.27,0.25,0.24), smoothstep(0.42,0.7,slope));
  float snow = smoothstep(53.0,57.0,h+nz*4.0) * smoothstep(0.45,0.2,slope);
  snow = max(snow, smoothstep(0.58,0.66,vnoise(vW.xz*0.07)) * smoothstep(55.0,59.0,h));
  col = mix(col, vec3(0.93,0.95,0.99), clamp(snow,0.0,1.0));
  vec3 lit = shade(col, n, vW);
  float c = h / 2.5; float fw = fwidth(c);
  float line = 1.0 - smoothstep(0.0, fw*1.4, abs(fract(c-0.5)-0.5));
  float band = smoothstep(uBandMin-0.6,uBandMin+0.6,h) * (1.0-smoothstep(uBandMax-0.6,uBandMax+0.6,h));
  lit += vec3(1.0)*line*0.035;
  lit += uAccent * line * band * (0.32 + 0.18*sin(uTime*1.8 - h*0.35));
  gl_FragColor = vec4(fogged(lit, vW), 1.0);
}`;

// Works for instanced vegetation/tents and for plain meshes (jeep, hiker) alike.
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
uniform vec3 uColor, uFog; uniform float uTime, uOpacity, uScale, uFogD;
varying vec3 vW;
${GLSL_NOISE}
void main(){
  vec2 p = vW.xz*uScale + vec2(uTime*0.006, uTime*0.0025);
  float n = fbm(p + fbm(p*1.7)*0.6);
  float a = smoothstep(0.5,0.78,n) * uOpacity;
  float d = length(vW - cameraPosition);
  a *= smoothstep(4.0, 26.0, d);
  vec3 col = mix(uColor*0.72, uColor, smoothstep(0.55,0.85,n));
  float fog = 1.0 - exp(-pow(d*uFogD*0.8, 2.0));
  gl_FragColor = vec4(mix(col, uFog, fog), a*(1.0-fog*0.7)); }`;

const ROUTE_VERT = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`;
const ROUTE_FRAG = /* glsl */ `
uniform float uProgress, uTime, uDim, uDash; uniform vec3 uDone, uTodo; varying vec2 vUv;
void main(){ float done = step(vUv.x, uProgress);
  float dash = mix(1.0, step(0.5, fract(vUv.x*140.0 - uTime*0.6)), uDash);
  float head = exp(-pow((vUv.x-uProgress)*90.0, 2.0)) * step(0.001, uProgress) * step(uProgress, 0.999) * uDash;
  vec3 col = mix(uTodo, uDone, done) + vec3(1.0,0.9,0.6)*head*1.5;
  float a = (mix(0.45*dash, 1.0, done) + head) * uDim;
  gl_FragColor = vec4(col, clamp(a,0.0,1.0)); }`;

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

/* ------------------------------------------------------------------ */
const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const UP = v3(0, 1, 0);
const col = (h: string) => new THREE.Color(h);
const ease = (t: number) => t * t * (3 - 2 * t);
const sstep = (e0: number, e1: number, x: number) => ease(Math.min(1, Math.max(0, (x - e0) / (e1 - e0))));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
function mulberry32(a: number) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
/** Piecewise-linear lookup through (xs → ys). */
function table(xs: number[], ys: number[], x: number) {
  if (x <= xs[0]) return ys[0];
  for (let i = 0; i < xs.length - 1; i++) if (x <= xs[i + 1]) return lerp(ys[i], ys[i + 1], (x - xs[i]) / (xs[i + 1] - xs[i]));
  return ys[ys.length - 1];
}

/** A ground-hugging polyline with cumulative lengths, sampled by distance. */
class Path {
  lens: number[] = [0];
  constructor(public pts: THREE.Vector3[]) { for (let i = 1; i < pts.length; i++) this.lens.push(this.lens[i - 1] + pts[i].distanceTo(pts[i - 1])); }
  get length() { return this.lens[this.lens.length - 1]; }
  at(d: number, out = v3()) {
    d = Math.max(0, Math.min(this.length, d));
    let lo = 0, hi = this.lens.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (this.lens[m] < d) lo = m; else hi = m; }
    const t = (d - this.lens[lo]) / Math.max(1e-6, this.lens[hi] - this.lens[lo]);
    return out.copy(this.pts[lo]).lerp(this.pts[hi], t);
  }
  /** Horizontal heading, averaged over a short stretch so the camera doesn't twitch on switchbacks. */
  heading(d: number) {
    const a = this.at(d - 3), b = this.at(d + 9);
    const h = b.sub(a); h.y = 0;
    return h.lengthSq() > 1e-6 ? h.normalize() : v3(1, 0, 0);
  }
  nearest(x: number, z: number) {
    let best = 0, bd = Infinity;
    this.pts.forEach((p, k) => { const dd = (p.x - x) ** 2 + (p.z - z) ** 2; if (dd < bd) { bd = dd; best = k; } });
    return this.lens[best];
  }
}

interface Pose { pos: THREE.Vector3; target: THREE.Vector3 }

export class MountainScene {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(50, 1, 0.3, 3000);
  private clock = new THREE.Clock();
  private U = {
    uSunDir: { value: v3() }, uSun: { value: col("#fff") }, uAmbSky: { value: col("#fff") }, uAmbGround: { value: col("#000") },
    uFog: { value: col("#000") }, uFogD: { value: 0.002 }, uTime: { value: 0 }, uShadow: { value: 0 },
  };
  private defines: Record<string, string>;
  private terrainMat!: THREE.ShaderMaterial;
  private skyMat!: THREE.ShaderMaterial;
  private sky!: THREE.Mesh;
  private stars!: THREE.Points;
  private clouds: THREE.ShaderMaterial[] = [];
  private tentMat?: THREE.ShaderMaterial;
  private ascentMat!: THREE.ShaderMaterial;
  private descentMat!: THREE.ShaderMaterial;
  private particles?: THREE.ShaderMaterial;
  private glows: THREE.Sprite[] = [];
  private labels = new Map<string, THREE.Sprite>();
  private trailCells = new Set<string>();
  // the journey: jeep on the road, then the hiker on the Lemosho trail; then down the Mweka route
  private road!: Path; private journey!: Path; private descent!: Path;
  private stopDist: number[] = []; private descStops: number[] = [];
  private jeep!: THREE.Group; private wheels: THREE.Object3D[] = [];
  private hiker!: THREE.Group; private legs: THREE.Object3D[] = []; private arms: THREE.Object3D[] = [];
  private headlamp!: THREE.Sprite;
  private walk = { phase: 0, amp: 0, lastD: 0 };
  private keys: Pose[] = [];
  private stop = 0; private sS = 0;
  private pointer = new THREE.Vector2();
  private pointerS = new THREE.Vector2();
  private raf = 0;
  private running = false;
  private disposed = false;
  private reduced: boolean;
  private quality: Quality;
  private heights!: Float32Array; private gridN = 0; private gridStep = 0;
  private perf = { frames: 0, time: 0, done: false };
  onFirstFrame?: () => void;
  onSlow?: () => void;

  constructor(canvas: HTMLCanvasElement, opts: { mobile: boolean; reducedMotion: boolean; quality: Quality }) {
    this.reduced = opts.reducedMotion;
    this.quality = opts.quality;
    const hi = opts.quality === "high";
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: hi ? "high-performance" : "low-power" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, hi ? (opts.mobile ? 1.5 : 1.75) : 1));
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.defines = hi ? { CLOUD_SHADOWS: "" } : {};

    this.buildTerrain(hi ? 300 : 150);
    this.buildSky();
    this.buildClouds(hi ? 2 : 1);
    this.buildRoutes();
    this.buildVegetation(hi);
    this.buildTents();
    this.buildCampMarkers(opts.mobile);
    this.buildActors();
    if (hi && !this.reduced) this.buildParticles();
    this.keys = this.buildKeys();

    this.resize();
    window.addEventListener("resize", this.resize);
    document.addEventListener("visibilitychange", this.onVis);
    this.running = true;
    this.loop();
  }

  setStop(s: number) { this.stop = Math.max(0, Math.min(STOP_COUNT - 1, s)); }
  setPointer(x: number, y: number) { if (!this.reduced) this.pointer.set(x, y); }

  private litMat(hex: string, extra: Record<string, THREE.IUniform> = {}) {
    return new THREE.ShaderMaterial({
      vertexShader: INST_VERT, fragmentShader: INST_FRAG, defines: this.defines,
      uniforms: { ...this.U, uSway: { value: 0 }, uGlow: { value: 0 }, uGlowColor: { value: col("#000") }, uColor: { value: col(hex) }, ...extra },
    });
  }

  /* ---------------- builders ---------------- */
  private buildTerrain(seg: number) {
    const size = 1100;
    const geo = new THREE.PlaneGeometry(size, size, seg, seg);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    this.gridN = seg + 1; this.gridStep = size / seg; this.heights = new Float32Array(pos.count);
    for (let i = 0; i < pos.count; i++) { const h = heightAt(pos.getX(i), pos.getZ(i)); pos.setY(i, h); this.heights[i] = h; }
    geo.computeVertexNormals();
    this.terrainMat = new THREE.ShaderMaterial({
      vertexShader: TERRAIN_VERT, fragmentShader: TERRAIN_FRAG, defines: this.defines,
      uniforms: { ...this.U, uAccent: { value: col("#fff") }, uBandMin: { value: 0 }, uBandMax: { value: 10 } },
    });
    this.scene.add(new THREE.Mesh(geo, this.terrainMat));
  }

  /** Fast bilinear height lookup from the terrain grid (for scattering thousands of objects). */
  private gridHeight(x: number, z: number) {
    const fx = (x + 550) / this.gridStep, fz = (z + 550) / this.gridStep;
    const ix = Math.max(0, Math.min(this.gridN - 2, Math.floor(fx))), iz = Math.max(0, Math.min(this.gridN - 2, Math.floor(fz)));
    const tx = fx - ix, tz = fz - iz, N = this.gridN, H = this.heights;
    const a = H[iz * N + ix], b = H[iz * N + ix + 1], c = H[(iz + 1) * N + ix], d = H[(iz + 1) * N + ix + 1];
    return a + (b - a) * tx + (c - a) * tz + (a - b - c + d) * tx * tz;
  }

  private buildSky() {
    this.skyMat = new THREE.ShaderMaterial({
      vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, side: THREE.BackSide, depthWrite: false,
      uniforms: { uZenith: { value: col("#000") }, uHorizon: { value: col("#000") }, uFog: { value: col("#000") }, uSun: { value: col("#fff") }, uSunDir: { value: v3() }, uGlow: { value: 1 } },
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 16), this.skyMat);
    this.sky.renderOrder = -2;
    this.scene.add(this.sky);
    const sp: number[] = [];
    const rnd = mulberry32(11);
    for (let i = 0; i < 2600; i++) {
      const u = rnd() * Math.PI * 2, y = Math.pow(rnd(), 0.7) * 0.98 + 0.02, r = Math.sqrt(1 - y * y);
      sp.push(Math.cos(u) * r * 1400, y * 1400, Math.sin(u) * r * 1400);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.Float32BufferAttribute(sp, 3));
    this.stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, transparent: true, depthWrite: false }));
    this.stars.renderOrder = -1;
    this.scene.add(this.stars);
  }

  private buildClouds(layers: number) {
    // The lower belt hangs over the rainforest; the jeep drives up through it onto the plateau.
    [[17 * VEX, 0.0045, 0.62], [25 * VEX, 0.0035, 0.42]].slice(0, layers).forEach(([y, scale, op]) => {
      const m = new THREE.ShaderMaterial({
        vertexShader: CLOUD_VERT, fragmentShader: CLOUD_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide,
        uniforms: { uColor: { value: col("#fff") }, uFog: { value: col("#000") }, uTime: { value: 0 }, uOpacity: { value: op }, uScale: { value: scale }, uFogD: { value: 0.002 } },
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), m);
      mesh.rotation.x = -Math.PI / 2; mesh.position.y = y;
      this.clouds.push(m); this.scene.add(mesh);
    });
  }

  /** Smooth path through x/z waypoints, resampled and dropped onto the ground. */
  private groundPath(xz: [number, number][], samples: number) {
    const rough = new THREE.CatmullRomCurve3(xz.map(([x, z]) => v3(x, 0, z)), false, "centripetal");
    return rough.getSpacedPoints(samples).map((p) => v3(p.x, heightAt(p.x, p.z), p.z));
  }

  private buildRoutes() {
    const xzOf = (ids: string[]) => ids.map((id) => { const c = camp(id); return [c.x, c.z] as [number, number]; });
    const roadPts = this.groundPath(ROAD, 160);
    const ascPts = this.groundPath(xzOf(ASCENT), 520);
    const descPts = this.groundPath(xzOf(DESCENT), 420);
    this.road = new Path(roadPts);
    this.journey = new Path([...roadPts, ...ascPts.slice(1)]);
    this.descent = new Path(descPts);
    [roadPts, ascPts, descPts].forEach((pts) => pts.forEach((p) => {
      const cx = Math.floor(p.x / 4), cz = Math.floor(p.z / 4);
      for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) this.trailCells.add(`${cx + i},${cz + j}`);
    }));

    // scroll stop → distance along the journey
    const R = this.road.length, J = this.journey;
    const jd = (id: string) => { const c = camp(id); return R + new Path(ascPts).nearest(c.x, c.z); };
    // s: 0 = Londorossi (jeep) · 0.55 = Morum Barrier Gate · 1..4 = camps · 5 = Uhuru
    this.stopDist = [0, R, jd("shira1"), jd("shira2"), jd("barranco"), jd("barafu"), J.length];
    const D = this.descent;
    this.descStops = [0, D.nearest(camp("millennium").x, camp("millennium").z), D.length * 0.74, D.length * 0.93, D.length];

    const mk = (done: string, todo: string, dim: number, dash = 1) => new THREE.ShaderMaterial({
      vertexShader: ROUTE_VERT, fragmentShader: ROUTE_FRAG, transparent: true, depthWrite: false,
      uniforms: { uProgress: { value: 0 }, uTime: { value: 0 }, uDim: { value: dim }, uDash: { value: dash }, uDone: { value: col(done) }, uTodo: { value: col(todo) } },
    });
    const lift = (pts: THREE.Vector3[], y: number) => new THREE.CatmullRomCurve3(pts.map((p) => p.clone().add(v3(0, y, 0))));
    this.ascentMat = mk("#f2c46d", "#f3efe6", 1);
    this.descentMat = mk("#a9d2f0", "#f3efe6", 0.8);
    const roadMat = mk("#8a6a48", "#8a6a48", 0.95, 0); roadMat.uniforms.uProgress.value = 1;
    this.scene.add(new THREE.Mesh(new THREE.TubeGeometry(lift(roadPts, 0.25), 300, 0.55, 5, false), roadMat));
    this.scene.add(new THREE.Mesh(new THREE.TubeGeometry(lift(ascPts, 0.6), 800, 0.22, 6, false), this.ascentMat));
    this.scene.add(new THREE.Mesh(new THREE.TubeGeometry(lift(descPts, 0.6), 600, 0.2, 6, false), this.descentMat));
  }

  private buildVegetation(hi: boolean) {
    const rnd = mulberry32(42);
    const caps = hi ? { tree: 9000, shrub: 3600, rock: 1800, farm: 1400 } : { tree: 2400, shrub: 900, rock: 500, farm: 350 };
    type Inst = { x: number; y: number; z: number; s: number; r: number; c: THREE.Color };
    const sets: Record<keyof typeof caps, Inst[]> = { tree: [], shrub: [], rock: [], farm: [] };
    const nearCamp = (x: number, z: number) => CAMPS.some((c) => (c.x - x) ** 2 + (c.z - z) ** 2 < 49);
    const onTrail = (x: number, z: number) => this.trailCells.has(`${Math.floor(x / 4)},${Math.floor(z / 4)}`);
    const tmp = new THREE.Color();
    for (let k = 0; k < 280000; k++) {
      const a = rnd() * Math.PI * 2, rr = Math.sqrt(rnd()) * 270;
      const x = Math.cos(a) * rr, z = Math.sin(a) * rr;
      const h = this.gridHeight(x, z);
      const slope = Math.hypot(this.gridHeight(x + 1.5, z) - h, this.gridHeight(x, z + 1.5) - h) / 1.5;
      if (slope > 0.9 * VEX || nearCamp(x, z)) continue;
      const hb = h / VEX + (noise(x * 0.08, z * 0.08) - 0.5) * 3;
      const p = rnd();
      // keep a clear corridor along the road and trail so the follow camera can see the hiker
      if (onTrail(x, z)) continue;
      if (hb > 10.5 && hb < 22 && p < 0.9 && sets.tree.length < caps.tree) {
        tmp.setHSL(0.27 + rnd() * 0.1, 0.45 + rnd() * 0.2, 0.1 + rnd() * 0.1);
        sets.tree.push({ x, y: h - 0.2, z, s: 0.7 + rnd() * 0.8, r: rnd() * 6.28, c: tmp.clone() });
      } else if (hb > 22.5 && hb < 33.5 && p < 0.32 && sets.shrub.length < caps.shrub) {
        tmp.setHSL(rnd() < 0.12 ? 0.86 + rnd() * 0.04 : 0.16 + rnd() * 0.08, 0.14 + rnd() * 0.14, 0.17 + rnd() * 0.08);
        sets.shrub.push({ x, y: h - 0.15, z, s: 0.45 + rnd() * 0.6, r: rnd() * 6.28, c: tmp.clone() });
      } else if (hb > 34 && hb < 47 && p < 0.16 && sets.rock.length < caps.rock) {
        tmp.setHSL(0.06 + rnd() * 0.04, 0.12 + rnd() * 0.1, 0.22 + rnd() * 0.14);
        sets.rock.push({ x, y: h - 0.2, z, s: 0.3 + rnd() * 0.7, r: rnd() * 6.28, c: tmp.clone() });
      } else if (hb > 1 && hb < 9 && p < 0.06 && sets.farm.length < caps.farm) {
        tmp.setHSL(0.24 + rnd() * 0.08, 0.4, 0.13 + rnd() * 0.08);
        sets.farm.push({ x, y: h - 0.3, z, s: 0.7 + rnd() * 0.7, r: rnd() * 6.28, c: tmp.clone() });
      }
    }
    const facet = (g: THREE.BufferGeometry) => { const n = g.toNonIndexed(); n.computeVertexNormals(); return n; };
    const add = (list: Inst[], geo: THREE.BufferGeometry, sway: number) => {
      if (!list.length) return;
      const mat = this.litMat("#ffffff", { uSway: { value: this.reduced ? 0 : sway } });
      const mesh = new THREE.InstancedMesh(geo, mat, list.length);
      const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = v3();
      list.forEach((it, i) => {
        q.setFromAxisAngle(UP, it.r); s.set(it.s, it.s * (0.85 + (i % 7) * 0.05), it.s);
        m.compose(v3(it.x, it.y, it.z), q, s); mesh.setMatrixAt(i, m); mesh.setColorAt(i, it.c);
      });
      mesh.frustumCulled = false;
      this.scene.add(mesh);
    };
    add(sets.tree, facet(new THREE.ConeGeometry(0.85, 3.3, 6).translate(0, 1.65, 0)), 0.05);
    add(sets.shrub, facet(new THREE.IcosahedronGeometry(0.6, 0).scale(0.8, 1.6, 0.8).translate(0, 0.7, 0)), 0.02);
    add(sets.rock, facet(new THREE.DodecahedronGeometry(0.75, 0).scale(1.2, 0.55, 1)), 0);
    add(sets.farm, facet(new THREE.IcosahedronGeometry(1.4, 0).scale(1, 0.8, 1).translate(0, 1, 0)), 0.02);
  }

  private buildTents() {
    const rnd = mulberry32(7);
    const colors = ["#f2c14e", "#e8783a", "#3f8f5a", "#3a6ea5", "#d9d2c0"].map(col);
    const list: { x: number; z: number; r: number; c: THREE.Color; s: number }[] = [];
    CAMPS.forEach((c) => {
      for (let i = 0, tries = 0; i < c.tents && tries < 200; tries++) {
        const a = rnd() * 6.28, d = 2.6 + rnd() * 5;
        const tx = c.x + Math.cos(a) * d, tz = c.z + Math.sin(a) * d;
        // pitch tents beside the trail, never on it (the follow camera walks this line)
        const clear = [this.journey, this.descent].every((p) => p.pts.every((q) => (q.x - tx) ** 2 + (q.z - tz) ** 2 > 12));
        if (!clear) continue;
        i++;
        list.push({ x: tx, z: tz, r: rnd() * 6.28, c: colors[Math.floor(rnd() * colors.length)], s: 1.0 + rnd() * 0.4 });
      }
    });
    const g = new THREE.ConeGeometry(0.85, 1.05, 4).translate(0, 0.5, 0).toNonIndexed(); g.computeVertexNormals();
    this.tentMat = this.litMat("#ffffff", { uGlowColor: { value: col("#ffb35c") } });
    const mesh = new THREE.InstancedMesh(g, this.tentMat, list.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion();
    list.forEach((t, i) => { q.setFromAxisAngle(UP, t.r); m.compose(v3(t.x, heightAt(t.x, t.z) - 0.05, t.z), q, v3(t.s, t.s, t.s * 1.3)); mesh.setMatrixAt(i, m); mesh.setColorAt(i, t.c); });
    mesh.frustumCulled = false;
    this.scene.add(mesh);
  }

  private buildCampMarkers(mobile: boolean) {
    const glowTex = makeGlowTexture();
    CAMPS.forEach((c) => {
      const p = v3(c.x, heightAt(c.x, c.z) + 0.9, c.z);
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: c.id === "uhuru" ? 0xffe2a0 : 0xf2c46d, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      s.position.copy(p).add(v3(0, 1.2, 0)); s.scale.setScalar(6);
      this.glows.push(s); this.scene.add(s);
      this.scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([p, p.clone().add(v3(0, 4, 0))]), new THREE.LineBasicMaterial({ color: 0xf3efe6, transparent: true, opacity: 0.8 })));
    });
    if (mobile) return;
    document.fonts?.ready.then(() => {
      if (this.disposed) return;
      CAMPS.forEach((c) => {
        const s = makeLabel(c.label); s.position.set(c.x, heightAt(c.x, c.z) + 7, c.z);
        this.labels.set(c.id, s); this.scene.add(s);
      });
    });
  }

  /** A low-poly safari jeep and a hiker with a pack, poles-less arms swinging, and a headlamp for summit night. */
  private buildActors() {
    const box = (w: number, h: number, d: number) => { const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(); g.computeVertexNormals(); return g; };
    // jeep (+z is forward)
    const jeep = new THREE.Group();
    const khaki = this.litMat("#8a9150"), dark = this.litMat("#1d2530"), tire = this.litMat("#202020"), rack = this.litMat("#3b3b36");
    const body = new THREE.Mesh(box(1.25, 0.6, 2.5), khaki); body.position.y = 0.72;
    const cabin = new THREE.Mesh(box(1.18, 0.55, 1.35), khaki); cabin.position.set(0, 1.28, -0.35);
    const glass = new THREE.Mesh(box(1.2, 0.36, 1.37), dark); glass.position.set(0, 1.32, -0.35);
    const roof = new THREE.Mesh(box(1.25, 0.08, 1.5), rack); roof.position.set(0, 1.6, -0.35);
    const spare = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.18, 10).rotateX(Math.PI / 2), tire); spare.position.set(0, 0.9, -1.36);
    jeep.add(body, cabin, glass, roof, spare);
    [[0.62, 0.85], [-0.62, 0.85], [0.62, -0.8], [-0.62, -0.8]].forEach(([x, z]) => {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 10).rotateZ(Math.PI / 2), tire);
      w.position.set(x, 0.34, z); this.wheels.push(w); jeep.add(w);
    });
    jeep.scale.setScalar(1.5);
    this.jeep = jeep; this.scene.add(jeep);

    // hiker (+z is forward)
    const hiker = new THREE.Group();
    const jacket = this.litMat("#d9542b"), pants = this.litMat("#2c3340"), skin = this.litMat("#d9a77e"), pack = this.litMat("#2f4a3a"), hat = this.litMat("#f2c46d");
    const torso = new THREE.Mesh(box(0.46, 0.62, 0.3), jacket); torso.position.y = 1.08;
    const bag = new THREE.Mesh(box(0.42, 0.58, 0.26), pack); bag.position.set(0, 1.12, -0.27);
    const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.17, 1), skin); head.position.y = 1.55;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.19, 0.14, 7), hat); cap.position.y = 1.69;
    hiker.add(torso, bag, head, cap);
    [0.12, -0.12].forEach((x) => {
      const hip = new THREE.Group(); hip.position.set(x, 0.78, 0);
      const leg = new THREE.Mesh(box(0.15, 0.78, 0.17), pants); leg.position.y = -0.39; hip.add(leg);
      this.legs.push(hip); hiker.add(hip);
    });
    [0.3, -0.3].forEach((x) => {
      const sh = new THREE.Group(); sh.position.set(x, 1.33, 0);
      const arm = new THREE.Mesh(box(0.11, 0.56, 0.13), jacket); arm.position.y = -0.28; sh.add(arm);
      this.arms.push(sh); hiker.add(sh);
    });
    this.headlamp = new THREE.Sprite(new THREE.SpriteMaterial({ map: makeGlowTexture(), color: 0xfff3c4, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
    this.headlamp.position.set(0, 1.6, 0.22); this.headlamp.scale.setScalar(1.6);
    hiker.add(this.headlamp);
    hiker.scale.setScalar(1.35);
    this.hiker = hiker; this.scene.add(hiker);
  }

  private buildParticles() {
    const n = 1400, pos = new Float32Array(n * 3), seed = new Float32Array(n), rnd = mulberry32(3);
    for (let i = 0; i < n; i++) { pos[i * 3] = rnd(); pos[i * 3 + 1] = rnd(); pos[i * 3 + 2] = rnd(); seed[i] = rnd(); }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
    this.particles = new THREE.ShaderMaterial({
      vertexShader: PART_VERT, fragmentShader: PART_FRAG, transparent: true, depthWrite: false,
      uniforms: { uTime: { value: 0 }, uSize: { value: 2.2 }, uBox: { value: 70 }, uFall: { value: 1 }, uCam: { value: v3() }, uColor: { value: col("#fff") }, uOpacity: { value: 0 } },
    });
    const pts = new THREE.Points(g, this.particles); pts.frustumCulled = false;
    this.scene.add(pts);
  }

  /** Scenic set-piece shots: the opening view and one per camp. The follow camera blends into these. */
  private buildKeys(): Pose[] {
    const C = (id: string) => { const c = camp(id); return v3(c.x, heightAt(c.x, c.z), c.z); };
    const summit = C("uhuru");
    const toward = (p: THREE.Vector3, t: number, lift = 4) => p.clone().lerp(summit, t).add(v3(0, lift, 0));
    const sunrise = v3(...P.sunrise.sunDir).setY(0).normalize();
    return [
      { pos: v3(-340, 95, 95), target: v3(-60, 58, 0) },                                     // opening: Kibo above the Shira Plateau
      { pos: C("shira1").add(v3(-30, 16, 32)), target: toward(C("shira1"), 0.35) },           // Shira 1
      { pos: C("shira2").add(v3(26, 12, 18)), target: v3(MERU.x, 30, MERU.z) },               // Shira 2: sunset over Mount Meru
      { pos: C("barranco").add(v3(-30, 18, 38)), target: toward(C("barranco"), 0.45) },       // Lava Tower → Barranco
      { pos: C("barafu").add(v3(30, 15, 34)), target: toward(C("barafu"), 0.5) },             // Barafu, summit night
      { pos: summit.clone().addScaledVector(sunrise, -14).add(v3(0, 6, 0)), target: v3(MAWENZI.x, (RIM - 12) * VEX, MAWENZI.z) }, // Uhuru sunrise
    ];
  }

  /** After the summit: pull out to the whole mountain and slowly circle it during the descent. */
  private overview(s: number, time: number): Pose {
    const ang = 0.45 + (s - 6) * 0.55 + (this.reduced ? 0 : time * 0.012);
    const r = 430 - (s - 6) * 18, y = 250 - (s - 6) * 30;
    return { pos: v3(Math.cos(ang) * r, y, Math.sin(ang) * r), target: v3(0, 48, 20) };
  }

  /* ---------------- runtime ---------------- */
  private resize = () => {
    const w = window.innerWidth, h = window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    const shift = w > 960 ? w * 0.34 : 0; // desktop: push the scene right of the content column
    if (shift) this.camera.setViewOffset(w + shift, h, 0, 0, w, h); else this.camera.clearViewOffset();
    this.camera.updateProjectionMatrix();
  };

  private onVis = () => {
    if (document.hidden) { this.running = false; cancelAnimationFrame(this.raf); }
    else if (!this.running && !this.disposed) { this.running = true; this.clock.getDelta(); this.loop(); }
  };

  private applyLight(s: number, ascProgress: number, descProgress: number) {
    const i = Math.min(Math.floor(s), STOP_COUNT - 2), f = ease(Math.min(1, s - i));
    const A = STOPS[i], B = STOPS[i + 1];
    const a = P[A.preset], b = P[B.preset];
    const c3 = (x: string, y: string) => col(x).lerp(col(y), f);
    const n = (x: number, y: number) => lerp(x, y, f);
    const sunDir = v3(...a.sunDir).lerp(v3(...b.sunDir), f).normalize();
    const sunI = n(a.sunI, b.sunI), starsA = n(a.stars, b.stars);
    const sun = c3(a.sun, b.sun).multiplyScalar(sunI);
    const ambI = n(a.ambI, b.ambI);
    const fog = c3(a.fog, b.fog), fogD = n(a.fogD, b.fogD);
    const U = this.U;
    U.uSunDir.value.copy(sunDir); U.uSun.value.copy(sun);
    U.uAmbSky.value.copy(c3(a.ambSky, b.ambSky).multiplyScalar(ambI)); U.uAmbGround.value.copy(c3(a.ambGround, b.ambGround).multiplyScalar(ambI));
    U.uFog.value.copy(fog); U.uFogD.value = fogD;
    U.uShadow.value = Math.max(0, Math.min(1, sunDir.y * 2.5)) * (1 - starsA);
    const t = this.terrainMat.uniforms;
    t.uAccent.value.copy(c3(A.accent, B.accent));
    const band = f > 0.5 ? B.band : A.band; t.uBandMin.value = band[0]; t.uBandMax.value = band[1];
    const sk = this.skyMat.uniforms;
    sk.uZenith.value.copy(c3(a.zenith, b.zenith)); sk.uHorizon.value.copy(c3(a.horizon, b.horizon)); sk.uFog.value.copy(fog);
    sk.uSun.value.copy(sun); sk.uSunDir.value.copy(sunDir); sk.uGlow.value = n(a.glow, b.glow);
    (this.stars.material as THREE.PointsMaterial).opacity = starsA;
    this.clouds.forEach((m) => { m.uniforms.uColor.value.copy(c3(a.cloud, b.cloud)); m.uniforms.uFog.value.copy(fog); m.uniforms.uFogD.value = fogD; });
    if (this.tentMat) this.tentMat.uniforms.uGlow.value = starsA * 0.55;
    (this.headlamp.material as THREE.SpriteMaterial).opacity = Math.min(1, starsA * 1.2);
    this.ascentMat.uniforms.uProgress.value = ascProgress;
    this.descentMat.uniforms.uProgress.value = descProgress;
    this.descentMat.uniforms.uDim.value = Math.min(1, Math.max(0.25, s - 4.5));
    if (this.particles) {
      // Spindrift on summit night; warm drifting motes lower down in daylight.
      const snow = Math.max(0, 1 - Math.abs(s - 4.6) / 1.3);
      const motes = Math.max(0, Math.min(1, s - 5.5)) * 0.5;
      const p = this.particles.uniforms;
      p.uOpacity.value = Math.max(snow * 0.9, motes);
      p.uFall.value = 0.15 + snow * 1.6;
      p.uSize.value = 1.4 + snow * 0.8;
      p.uColor.value.copy(snow > motes ? col("#f4f8ff") : col("#ffe6b0"));
    }
    this.renderer.setClearColor(fog);
    const near = Math.round(s);
    const show = [...STOPS[near].labels];
    return show;
  }

  /** Where the jeep / hiker is for scroll position s, and the follow-camera pose behind them. */
  private follow(s: number, dt: number) {
    const S = [0, 0.55, 1, 2, 3, 4, 5];
    const R = this.road.length;
    let actor: THREE.Vector3, heading: THREE.Vector3, d: number;
    if (s <= 5) {
      d = table(S, this.stopDist, s);
      actor = this.journey.at(d); heading = this.journey.heading(d);
    } else {
      d = table([5, 6, 7, 8, 9], this.descStops, s);
      actor = this.descent.at(d); heading = this.descent.heading(d);
    }
    const driving = s <= 5 && d < R - 0.5;
    // jeep: drives the road, then waits at the Morum Barrier drop-off
    const jd = driving ? d : R;
    const jp = this.road.at(jd), jh = this.road.heading(Math.min(jd, R - 2));
    this.jeep.position.copy(jp);
    this.jeep.lookAt(jp.clone().add(jh));
    this.wheels.forEach((w) => (w.rotation.x = jd * 1.2));
    // hiker: appears at the gate and walks; legs and arms swing while you scroll
    this.hiker.visible = !driving;
    if (!driving) {
      this.hiker.position.copy(actor);
      this.hiker.lookAt(actor.clone().add(heading));
      const moved = Math.abs(d - this.walk.lastD);
      this.walk.phase += moved * 1.7;
      this.walk.amp = lerp(this.walk.amp, Math.min(1, (moved / Math.max(dt, 1e-3)) / 4), Math.min(1, dt * 8));
      const sw = Math.sin(this.walk.phase) * 0.65 * this.walk.amp;
      this.legs[0].rotation.x = sw; this.legs[1].rotation.x = -sw;
      this.arms[0].rotation.x = -sw * 0.8; this.arms[1].rotation.x = sw * 0.8;
    }
    this.walk.lastD = d;

    // chase camera: higher and further back behind the jeep, closer behind the hiker
    const m = sstep(R - 12, R + 12, s <= 5 ? d : 1e9);
    const back = lerp(18, 14, m), up = lerp(8, 7, m);
    const side = v3().crossVectors(heading, UP).normalize();
    // offset to the left of the trail so the jeep / hiker sits right of centre, clear of the text column
    const pos = actor.clone().addScaledVector(heading, -back).add(v3(0, up, 0)).addScaledVector(side, -5.5);
    const target = actor.clone().addScaledVector(heading, 5).add(v3(0, 1.6, 0)).addScaledVector(side, -1.5);
    const ascProgress = s <= 5 ? Math.max(0, (d - R) / (this.journey.length - R)) : 1;
    const descProgress = s > 5 ? d / this.descent.length : 0;
    return { pose: { pos, target }, ascProgress, descProgress };
  }

  private loop = () => {
    if (!this.running) return;
    this.raf = requestAnimationFrame(this.loop);
    const dt = Math.min(this.clock.getDelta(), 0.1);
    const time = this.reduced ? 0 : this.clock.elapsedTime;

    // Performance watchdog: if "Summit" mode can't hold ~28 fps, tell the page so it can drop to "Trek".
    if (this.quality === "high" && !this.perf.done && this.clock.elapsedTime > 1.5) {
      this.perf.frames++; this.perf.time += dt;
      if (this.perf.time > 3) { this.perf.done = true; if (this.perf.frames / this.perf.time < 28) this.onSlow?.(); }
    }

    // Smooth the scroll position once; everything below derives from it, so jeep, hiker and camera stay in step.
    this.sS = this.reduced ? this.stop : lerp(this.sS, this.stop, 1 - Math.pow(0.004, dt));
    const s = this.sS;
    const { pose: chase, ascProgress, descProgress } = this.follow(s, dt);

    let pos: THREE.Vector3, target: THREE.Vector3;
    if (s <= 5) {
      // Between camps: follow the hiker. Near a camp (or the opening): swing out to that camp's scenic shot.
      const n = Math.round(s), dist = Math.abs(s - n);
      const w = n === 0 ? 1 - sstep(0.02, 0.38, s) : 1 - sstep(0.06, 0.42, dist);
      pos = chase.pos.lerp(this.keys[n].pos, w);
      target = chase.target.lerp(this.keys[n].target, w);
    } else {
      // After the summit: pull back to reveal the whole mountain.
      const o = this.overview(s, time), t = sstep(5.05, 5.9, s);
      pos = this.keys[5].pos.clone().lerp(o.pos, t);
      target = this.keys[5].target.clone().lerp(o.target, t);
    }

    this.pointerS.lerp(this.pointer, 1 - Math.pow(0.02, dt));
    const fwd = target.clone().sub(pos).normalize();
    const right = v3().crossVectors(fwd, UP).normalize();
    const reach = Math.min(pos.distanceTo(target), 120);
    this.camera.position.copy(pos).addScaledVector(right, this.pointerS.x * reach * 0.05).add(v3(0, -this.pointerS.y * reach * 0.025, 0));
    const ground = heightAt(this.camera.position.x, this.camera.position.z) + 2.5;
    if (this.camera.position.y < ground) this.camera.position.y = ground;
    this.camera.lookAt(target);

    const showLabels = this.applyLight(s, ascProgress, descProgress);
    this.U.uTime.value = time;
    this.clouds.forEach((m) => (m.uniforms.uTime.value = time));
    this.ascentMat.uniforms.uTime.value = time; this.descentMat.uniforms.uTime.value = time;
    if (this.particles) { this.particles.uniforms.uTime.value = time; this.particles.uniforms.uCam.value.copy(this.camera.position); }
    this.glows.forEach((g, n) => g.scale.setScalar(5.5 + Math.sin(time * 2 + n) * 0.8));
    this.labels.forEach((l, id) => {
      const m = l.material as THREE.SpriteMaterial;
      m.opacity += ((showLabels.includes(id) ? 1 : 0) - m.opacity) * Math.min(1, dt * 6);
      l.visible = m.opacity > 0.02;
    });
    this.sky.position.copy(this.camera.position);
    this.stars.position.copy(this.camera.position);

    this.renderer.render(this.scene, this.camera);
    if (this.onFirstFrame) { const cb = this.onFirstFrame; this.onFirstFrame = undefined; cb(); }
  };

  dispose() {
    this.disposed = true; this.running = false;
    cancelAnimationFrame(this.raf);
    window.removeEventListener("resize", this.resize);
    document.removeEventListener("visibilitychange", this.onVis);
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
      const mat = m.material as THREE.Material | THREE.Material[] | undefined;
      (Array.isArray(mat) ? mat : mat ? [mat] : []).forEach((x) => { (x as THREE.SpriteMaterial).map?.dispose(); x.dispose(); });
    });
    this.renderer.dispose();
    this.renderer.forceContextLoss();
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
