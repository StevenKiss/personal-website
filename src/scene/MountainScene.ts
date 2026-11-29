import * as THREE from "three";
import { heightAt, MAWENZI, RIM } from "./terrain";

/* ------------------------------------------------------------------ */
/*  Lighting / sky presets — the climb runs dusk → night → sunrise,     */
/*  like a real Kilimanjaro summit push.                                */
/* ------------------------------------------------------------------ */
interface Preset {
  zenith: string; horizon: string; sunDir: [number, number, number]; sun: string; sunI: number;
  ambSky: string; ambGround: string; ambI: number; fog: string; fogD: number; stars: number; cloud: string; glow: number;
}
const P: Record<string, Preset> = {
  dusk:    { zenith: "#1a2350", horizon: "#e48a5e", sunDir: [-0.8, 0.07, 0.45], sun: "#ffb27c", sunI: 1.15, ambSky: "#7484b8", ambGround: "#3a2a20", ambI: 0.7, fog: "#8c6474", fogD: 0.0016, stars: 0.15, cloud: "#f1b494", glow: 1 },
  blue:    { zenith: "#0d1537", horizon: "#46497a", sunDir: [-0.9, -0.02, 0.3], sun: "#9a96d8", sunI: 0.8, ambSky: "#5a6aa6", ambGround: "#1c1c2c", ambI: 0.8, fog: "#2e3463", fogD: 0.0022, stars: 0.55, cloud: "#7a7cab", glow: 0.4 },
  night:   { zenith: "#050914", horizon: "#141c3e", sunDir: [0.3, 0.65, 0.5], sun: "#a9bdf0", sunI: 1.0, ambSky: "#3d4c86", ambGround: "#131624", ambI: 0.85, fog: "#141c44", fogD: 0.0021, stars: 1, cloud: "#46507a", glow: 0 },
  predawn: { zenith: "#0b1232", horizon: "#7a4064", sunDir: [0.72, -0.01, -0.7], sun: "#d892a6", sunI: 0.85, ambSky: "#4c568e", ambGround: "#201a2c", ambI: 0.8, fog: "#43325a", fogD: 0.002, stars: 0.6, cloud: "#9a7898", glow: 0.7 },
  sunrise: { zenith: "#26386f", horizon: "#ff9c5c", sunDir: [0.72, 0.07, -0.7], sun: "#ffc68c", sunI: 1.3, ambSky: "#6e7cae", ambGround: "#3a2a24", ambI: 0.55, fog: "#d88f7c", fogD: 0.0017, stars: 0.05, cloud: "#ffd2b4", glow: 1.4 },
  day:     { zenith: "#3c6eb0", horizon: "#cfe0ec", sunDir: [0.5, 0.6, -0.3], sun: "#fff1d8", sunI: 1.05, ambSky: "#8eaad0", ambGround: "#4a4030", ambI: 0.6, fog: "#bfd2e0", fogD: 0.0016, stars: 0, cloud: "#ffffff", glow: 0.3 },
  golden:  { zenith: "#4a72a6", horizon: "#f2c18e", sunDir: [0.6, 0.22, -0.5], sun: "#ffd9a8", sunI: 1.15, ambSky: "#90a6c8", ambGround: "#4a3a2a", ambI: 0.6, fog: "#dcbc9c", fogD: 0.0018, stars: 0, cloud: "#fff0dc", glow: 0.8 },
};

/* One keyframe per page section ("stop"). */
const STOP_PRESET = ["dusk", "dusk", "blue", "night", "predawn", "sunrise", "day", "day", "day", "golden"];
const STOP_ACCENT = ["#e7c77a", "#93d6a4", "#cfb0e0", "#e3ad72", "#a9d2f0", "#f2c46d", "#f2c46d", "#f2c46d", "#a9d2f0", "#e7c77a"];
const STOP_BAND: [number, number][] = [[-2, 10], [10, 22], [22, 34], [34, 45], [45, 60], [50, 60], [-99, -98], [-99, -98], [-99, -98], [-2, 10]];
export const STOP_COUNT = STOP_PRESET.length;

/* ------------------------------------------------------------------ */
const GLSL_NOISE = /* glsl */ `
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.0-2.0*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),u.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),u.x), u.y); }
float fbm(vec2 p){ float s=0.0, a=0.5; for(int i=0;i<5;i++){ s+=a*vnoise(p); p*=2.03; a*=0.5; } return s; }
`;

const TERRAIN_VERT = /* glsl */ `
varying float vH; varying vec3 vN; varying vec3 vW;
void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; vH = position.y;
  vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`;

const TERRAIN_FRAG = /* glsl */ `
uniform vec3 uSunDir, uSun, uAmbSky, uAmbGround, uFog, uAccent;
uniform float uFogD, uBandMin, uBandMax, uTime;
varying float vH; varying vec3 vN; varying vec3 vW;
${GLSL_NOISE}
void main(){
  vec3 n = normalize(vN); float h = vH;
  float nz = vnoise(vW.xz*0.15)*0.6 + vnoise(vW.xz*0.6)*0.4;
  float slope = 1.0 - n.y; float j = (nz-0.5)*2.0;
  vec3 field = mix(vec3(0.31,0.38,0.17), vec3(0.47,0.43,0.22), step(0.5, hash(floor(vW.xz*0.09))));
  vec3 forest = vec3(0.09,0.23,0.12)*(0.75+0.5*nz);
  vec3 moor = mix(vec3(0.37,0.37,0.2), vec3(0.36,0.28,0.35), nz);
  vec3 desert = mix(vec3(0.44,0.35,0.27), vec3(0.3,0.27,0.25), nz);
  vec3 scree = vec3(0.5,0.48,0.46)*(0.85+0.3*nz);
  vec3 col = field;
  col = mix(col, forest, smoothstep(9.0,11.5,h+j));
  col = mix(col, moor,   smoothstep(21.0,23.5,h+j));
  col = mix(col, desert, smoothstep(33.0,35.5,h+j*1.5));
  col = mix(col, scree,  smoothstep(44.0,46.5,h+j*1.5));
  col = mix(col, vec3(0.27,0.25,0.24), smoothstep(0.42,0.7,slope));
  float snow = smoothstep(47.5,51.0,h+nz*4.0) * smoothstep(0.4,0.18,slope);
  snow = max(snow, smoothstep(0.6,0.68,vnoise(vW.xz*0.07)) * smoothstep(49.0,52.0,h));
  col = mix(col, vec3(0.93,0.95,0.99), clamp(snow,0.0,1.0));
  float diff = max(dot(n, normalize(uSunDir)), 0.0);
  vec3 amb = mix(uAmbGround, uAmbSky, n.y*0.5+0.5);
  vec3 lit = col * (amb + uSun*diff);
  float c = h / 2.5; float fw = fwidth(c);
  float line = 1.0 - smoothstep(0.0, fw*1.4, abs(fract(c-0.5)-0.5));
  float band = smoothstep(uBandMin-0.6,uBandMin+0.6,h) * (1.0-smoothstep(uBandMax-0.6,uBandMax+0.6,h));
  lit += vec3(1.0)*line*0.045;
  lit += uAccent * line * band * (0.32 + 0.18*sin(uTime*1.8 - h*0.35)) * smoothstep(2.0, 8.0, h);
  float d = length(vW - cameraPosition);
  float fog = 1.0 - exp(-pow(d*uFogD, 2.0));
  gl_FragColor = vec4(mix(lit, uFog, clamp(fog,0.0,1.0)), 1.0);
}`;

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
  a *= smoothstep(4.0, 26.0, d);                 // fade when the camera flies through
  vec3 col = mix(uColor*0.72, uColor, smoothstep(0.55,0.85,n));
  float fog = 1.0 - exp(-pow(d*uFogD*0.8, 2.0));
  gl_FragColor = vec4(mix(col, uFog, fog), a*(1.0-fog*0.7)); }`;

const ROUTE_VERT = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`;
const ROUTE_FRAG = /* glsl */ `
uniform float uProgress, uTime; uniform vec3 uDone, uTodo; varying vec2 vUv;
void main(){ float done = step(vUv.x, uProgress);
  float dash = step(0.5, fract(vUv.x*140.0 - uTime*0.6));
  float head = exp(-pow((vUv.x-uProgress)*90.0, 2.0));
  vec3 col = mix(uTodo, uDone, done) + vec3(1.0,0.9,0.6)*head*1.5;
  float a = mix(0.5*dash, 1.0, done) + head;
  gl_FragColor = vec4(col, clamp(a,0.0,1.0)); }`;

/* ------------------------------------------------------------------ */
const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const col = (h: string) => new THREE.Color(h);
const ease = (t: number) => t * t * (3 - 2 * t);

interface Key { pos: THREE.Vector3; target: THREE.Vector3; progress: number }

export class MountainScene {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(48, 1, 0.5, 3000);
  private clock = new THREE.Clock();
  private terrainMat: THREE.ShaderMaterial;
  private skyMat: THREE.ShaderMaterial;
  private sky: THREE.Mesh;
  private stars: THREE.Points;
  private clouds: THREE.ShaderMaterial[] = [];
  private routeMat: THREE.ShaderMaterial;
  private campSprites: THREE.Sprite[] = [];
  private labels: THREE.Sprite[] = [];
  private keys: Key[] = [];
  private stop = 0;
  private pointer = new THREE.Vector2();
  private pointerS = new THREE.Vector2();
  private camPos = v3(); private camTarget = v3();
  private raf = 0;
  private running = false;
  private disposed = false;
  private reduced: boolean;
  private shift = 0;
  onFirstFrame?: () => void;

  constructor(canvas: HTMLCanvasElement, opts: { mobile: boolean; reducedMotion: boolean }) {
    this.reduced = opts.reducedMotion;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, opts.mobile ? 1.5 : 1.75));
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace;

    /* terrain */
    const seg = opts.mobile ? 170 : 300;
    const geo = new THREE.PlaneGeometry(1100, 1100, seg, seg);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) pos.setY(i, heightAt(pos.getX(i), pos.getZ(i)));
    geo.computeVertexNormals();
    this.terrainMat = new THREE.ShaderMaterial({
      vertexShader: TERRAIN_VERT, fragmentShader: TERRAIN_FRAG,
      uniforms: {
        uSunDir: { value: v3() }, uSun: { value: col("#fff") }, uAmbSky: { value: col("#fff") }, uAmbGround: { value: col("#000") },
        uFog: { value: col("#000") }, uFogD: { value: 0.002 }, uAccent: { value: col("#fff") },
        uBandMin: { value: 0 }, uBandMax: { value: 10 }, uTime: { value: 0 },
      },
    });
    this.scene.add(new THREE.Mesh(geo, this.terrainMat));

    /* sky + stars follow the camera */
    this.skyMat = new THREE.ShaderMaterial({
      vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, side: THREE.BackSide, depthWrite: false,
      uniforms: { uZenith: { value: col("#000") }, uHorizon: { value: col("#000") }, uFog: { value: col("#000") }, uSun: { value: col("#fff") }, uSunDir: { value: v3() }, uGlow: { value: 1 } },
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 16), this.skyMat);
    this.sky.renderOrder = -2;
    this.scene.add(this.sky);
    const starGeo = new THREE.BufferGeometry();
    const sp: number[] = [];
    for (let i = 0; i < 2200; i++) {
      const u = Math.random() * Math.PI * 2, y = Math.pow(Math.random(), 0.7) * 0.98 + 0.02;
      const r = Math.sqrt(1 - y * y);
      sp.push(Math.cos(u) * r * 1400, y * 1400, Math.sin(u) * r * 1400);
    }
    starGeo.setAttribute("position", new THREE.Float32BufferAttribute(sp, 3));
    this.stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, transparent: true, depthWrite: false }));
    this.stars.renderOrder = -1;
    this.scene.add(this.stars);

    /* cloud belt the camera climbs through */
    [[17, 0.0045, 0.62], [26, 0.0035, 0.45]].forEach(([y, scale, op]) => {
      const m = new THREE.ShaderMaterial({
        vertexShader: CLOUD_VERT, fragmentShader: CLOUD_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide,
        uniforms: { uColor: { value: col("#fff") }, uFog: { value: col("#000") }, uTime: { value: 0 }, uOpacity: { value: op }, uScale: { value: scale }, uFogD: { value: 0.002 } },
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), m);
      mesh.rotation.x = -Math.PI / 2; mesh.position.y = y;
      this.clouds.push(m); this.scene.add(mesh);
    });

    /* the route: Machame-style approach from the SW, around the south circuit, up to the rim */
    const ctrl = [[175, 2.75], [152, 2.6], [131, 2.45], [112, 2.2], [94, 1.95], [77, 1.6], [60, 1.25], [48, 0.95], [40, 0.8], [27, 1.0], [14.5, 1.35]]
      .map(([r, a]) => { const x = Math.cos(a) * r, z = Math.sin(a) * r; return v3(x, heightAt(x, z) + 1, z); });
    const rough = new THREE.CatmullRomCurve3(ctrl);
    const pts = rough.getSpacedPoints(420).map((p) => v3(p.x, heightAt(p.x, p.z) + 0.9, p.z));
    const route = new THREE.CatmullRomCurve3(pts);
    this.routeMat = new THREE.ShaderMaterial({
      vertexShader: ROUTE_VERT, fragmentShader: ROUTE_FRAG, transparent: true, depthWrite: false,
      uniforms: { uProgress: { value: 0 }, uTime: { value: 0 }, uDone: { value: col("#f2c46d") }, uTodo: { value: col("#f3efe6") } },
    });
    this.scene.add(new THREE.Mesh(new THREE.TubeGeometry(route, 600, 0.26, 6, false), this.routeMat));

    // arc-length fraction of each camp along the hugged route
    const campIdx = [0, 2, 4, 6, 8, 10];
    const campPos = campIdx.map((i) => { const c = ctrl[i]; return v3(c.x, heightAt(c.x, c.z) + 0.9, c.z); });
    const campFrac = campPos.map((c) => { let best = 0, bd = Infinity; pts.forEach((p, k) => { const d = p.distanceToSquared(c); if (d < bd) { bd = d; best = k; } }); return best / (pts.length - 1); });

    const glowTex = makeGlowTexture();
    campPos.forEach((c) => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xf2c46d, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      s.position.copy(c).add(v3(0, 1.2, 0)); s.scale.setScalar(7);
      this.campSprites.push(s); this.scene.add(s);
      const pole = new THREE.Line(new THREE.BufferGeometry().setFromPoints([c, c.clone().add(v3(0, 4, 0))]), new THREE.LineBasicMaterial({ color: 0xf3efe6, transparent: true, opacity: 0.8 }));
      this.scene.add(pole);
    });
    document.fonts?.ready.then(() => {
      if (this.disposed || opts.mobile) return;
      ["TRAILHEAD", "CAMP 1 · RAINFOREST", "CAMP 2 · MOORLAND", "CAMP 3 · ALPINE DESERT", "CAMP 4 · ARCTIC", "UHURU PEAK · 19,341 FT"].forEach((t, i) => {
        const s = makeLabel(t); s.position.copy(campPos[i]).add(v3(0, 6.5, 0)); this.labels[i] = s; this.scene.add(s);
      });
    });

    /* camera keyframes, one per page stop */
    const summit = campPos[5];
    const out = (p: THREE.Vector3) => v3(p.x, 0, p.z).normalize();
    const campKey = (p: THREE.Vector3, frac: number): Key => {
      const o = out(p), side = v3().crossVectors(v3(0, 1, 0), o);
      return { pos: p.clone().addScaledVector(o, 44).add(v3(0, 19, 0)).addScaledVector(side, 10), target: p.clone().lerp(summit, 0.4).add(v3(0, 3, 0)), progress: frac };
    };
    const dir = (a: number, r: number, y: number) => v3(Math.cos(a) * r, y, Math.sin(a) * r);
    const sunrise = v3(...P.sunrise.sunDir).normalize();
    this.keys = [
      { pos: dir(2.72, 225, 26), target: v3(0, 34, 0), progress: 0 },
      campKey(campPos[1], campFrac[1]),
      campKey(campPos[2], campFrac[2]),
      campKey(campPos[3], campFrac[3]),
      campKey(campPos[4], campFrac[4]),
      { pos: summit.clone().addScaledVector(sunrise.clone().setY(0).normalize(), -13).add(v3(0, 5, 0)), target: v3(MAWENZI.x, RIM - 6, MAWENZI.z), progress: 1 },
      { pos: dir(0.2, 300, 120), target: v3(0, 22, 0), progress: 1 },
      { pos: dir(-0.9, 310, 95), target: v3(0, 22, 0), progress: 1 },
      { pos: dir(-2.0, 290, 70), target: v3(0, 26, 0), progress: 1 },
      { pos: dir(2.95, 240, 20), target: v3(0, 34, 0), progress: 1 },
    ];
    this.camPos.copy(this.keys[0].pos); this.camTarget.copy(this.keys[0].target);

    this.resize();
    window.addEventListener("resize", this.resize);
    document.addEventListener("visibilitychange", this.onVis);
    this.running = true;
    this.loop();
  }

  setStop(s: number) { this.stop = Math.max(0, Math.min(STOP_COUNT - 1, s)); }
  setPointer(x: number, y: number) { if (!this.reduced) this.pointer.set(x, y); }

  private resize = () => {
    const w = window.innerWidth, h = window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    // Desktop: push the mountain right so the content column on the left stays clear.
    this.shift = w > 960 ? w * 0.34 : 0;
    if (this.shift) this.camera.setViewOffset(w + this.shift, h, 0, 0, w, h); else this.camera.clearViewOffset();
    this.camera.updateProjectionMatrix();
  };

  private onVis = () => {
    if (document.hidden) { this.running = false; cancelAnimationFrame(this.raf); }
    else if (!this.running && !this.disposed) { this.running = true; this.clock.getDelta(); this.loop(); }
  };

  private applyPreset(i: number, f: number) {
    const a = P[STOP_PRESET[i]], b = P[STOP_PRESET[Math.min(i + 1, STOP_COUNT - 1)]];
    const c3 = (x: string, y: string) => col(x).lerp(col(y), f);
    const n = (x: number, y: number) => x + (y - x) * f;
    const sunDir = v3(...a.sunDir).lerp(v3(...b.sunDir), f).normalize();
    const sun = c3(a.sun, b.sun).multiplyScalar(n(a.sunI, b.sunI));
    const ambI = n(a.ambI, b.ambI);
    const fog = c3(a.fog, b.fog), fogD = n(a.fogD, b.fogD);
    const t = this.terrainMat.uniforms;
    t.uSunDir.value.copy(sunDir); t.uSun.value.copy(sun);
    t.uAmbSky.value.copy(c3(a.ambSky, b.ambSky).multiplyScalar(ambI)); t.uAmbGround.value.copy(c3(a.ambGround, b.ambGround).multiplyScalar(ambI));
    t.uFog.value.copy(fog); t.uFogD.value = fogD;
    t.uAccent.value.copy(c3(STOP_ACCENT[i], STOP_ACCENT[Math.min(i + 1, STOP_COUNT - 1)]));
    const bandA = STOP_BAND[i], bandB = STOP_BAND[Math.min(i + 1, STOP_COUNT - 1)];
    const useB = f > 0.5; t.uBandMin.value = (useB ? bandB : bandA)[0]; t.uBandMax.value = (useB ? bandB : bandA)[1];
    const s = this.skyMat.uniforms;
    s.uZenith.value.copy(c3(a.zenith, b.zenith)); s.uHorizon.value.copy(c3(a.horizon, b.horizon)); s.uFog.value.copy(fog);
    s.uSun.value.copy(sun); s.uSunDir.value.copy(sunDir); s.uGlow.value = n(a.glow, b.glow);
    (this.stars.material as THREE.PointsMaterial).opacity = n(a.stars, b.stars);
    this.clouds.forEach((m) => { m.uniforms.uColor.value.copy(c3(a.cloud, b.cloud)); m.uniforms.uFog.value.copy(fog); m.uniforms.uFogD.value = fogD; });
    this.renderer.setClearColor(fog);
  }

  private loop = () => {
    if (!this.running) return;
    this.raf = requestAnimationFrame(this.loop);
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const time = this.reduced ? 0 : this.clock.elapsedTime;

    const i = Math.min(Math.floor(this.stop), STOP_COUNT - 2);
    const f = ease(Math.min(1, this.stop - i));
    const a = this.keys[i], b = this.keys[i + 1];
    const wantPos = a.pos.clone().lerp(b.pos, f);
    const wantTarget = a.target.clone().lerp(b.target, f);
    // slow drift on wide shots keeps the scene alive
    if (!this.reduced && i >= 5) { const ang = time * 0.02; wantPos.applyAxisAngle(v3(0, 1, 0), Math.sin(ang) * 0.12); }

    const k = this.reduced ? 1 : 1 - Math.pow(0.0015, dt);
    this.camPos.lerp(wantPos, k); this.camTarget.lerp(wantTarget, k);
    this.pointerS.lerp(this.pointer, 1 - Math.pow(0.02, dt));

    const fwd = this.camTarget.clone().sub(this.camPos).normalize();
    const right = v3().crossVectors(fwd, v3(0, 1, 0)).normalize();
    const dist = this.camPos.distanceTo(this.camTarget);
    this.camera.position.copy(this.camPos).addScaledVector(right, this.pointerS.x * dist * 0.06).add(v3(0, -this.pointerS.y * dist * 0.03, 0));
    // never dip below the ground
    const ground = heightAt(this.camera.position.x, this.camera.position.z) + 2.5;
    if (this.camera.position.y < ground) this.camera.position.y = ground;
    this.camera.lookAt(this.camTarget);

    this.applyPreset(i, f);
    this.terrainMat.uniforms.uTime.value = time;
    this.clouds.forEach((m) => (m.uniforms.uTime.value = time));
    this.routeMat.uniforms.uTime.value = time;
    this.routeMat.uniforms.uProgress.value = a.progress + (b.progress - a.progress) * f;
    this.campSprites.forEach((s, n) => s.scale.setScalar(6 + Math.sin(time * 2 + n) * 0.8));
    this.labels.forEach((l, n) => {
      if (!l) return;
      const near = Math.max(0, 1 - Math.abs(n - this.stop) / 0.8);
      const show = this.stop < 4.5 && n === 5 ? Math.max(near, 0.9) : near;
      (l.material as THREE.SpriteMaterial).opacity += (show - (l.material as THREE.SpriteMaterial).opacity) * 0.15;
      l.visible = (l.material as THREE.SpriteMaterial).opacity > 0.02;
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
      (Array.isArray(mat) ? mat : mat ? [mat] : []).forEach((x) => x.dispose());
    });
    this.renderer.dispose();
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
  g.fillStyle = "rgba(10,14,28,0.78)"; g.beginPath(); g.roundRect(0, 0, w, 56, 12); g.fill();
  g.strokeStyle = "rgba(242,196,109,0.75)"; g.lineWidth = 2; g.stroke();
  g.fillStyle = "#f3efe6"; g.textBaseline = "middle"; g.fillText(text, 18, 30);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false, depthTest: true, sizeAttenuation: false }));
  const hgt = 0.032; s.scale.set((hgt * w) / 56, hgt, 1); s.renderOrder = 5;
  return s;
}
