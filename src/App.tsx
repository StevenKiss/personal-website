import {ViewSwitch} from "./ViewSwitch";
import { pic } from "./img";
import { useEffect, useMemo, useRef, useState } from "react";
import { CONTACT, COURSE_GROUPS, CRAGS, GPA, HOBBIES, PAPERS, ZONES, type Route, type Zone } from "./data";

/* ------------------------------------------------------------------ */
/*  Climb progress: one "stop" per section. Shared by the 3D scene      */
/*  and the altimeter without re-rendering the whole page.             */
/* ------------------------------------------------------------------ */
type Listener = (s: number) => void;
const climb = { s: 0, listeners: new Set<Listener>() };
const emit = (s: number) => { climb.s = s; climb.listeners.forEach((l) => l(s)); };

// Real Lemosho elevations (feet) and place names for each page stop.
const STOP_ALT = [7380, 11844, 12631, 12795, 15331, 19341, 12959, 9800, 7200, 5381];
const chapters = ["Trailhead", "MITRE & NSIC", "Kimberly-Clark", "ChiPT & TMIC", "Ibotta & MI.N.DS", "Summit & contact", "Projects", "Papers", "Coursework", "About"];
const STOP_NAME = ["Londorossi Gate", "Shira 1 Camp", "Shira 2 Camp", "Barranco Camp", "Barafu Camp", "Uhuru Peak", "Millennium Camp", "Mweka Trail", "Rainforest", "Mweka Gate"];
const ASCENT: Zone[] = ZONES; // Shira 1 → Barafu

type Quality = "high" | "low";
const QUALITY_KEY = "summit-graphics";
type Preference = Quality | "auto";
function preference(): Preference {
  try { const q = localStorage.getItem(QUALITY_KEY); if(q==="high"||q==="low")return q; } catch {}
  return "auto";
}
function automaticQuality(): Quality {
  const nav=navigator as Navigator & {deviceMemory?:number; connection?:{saveData:boolean}};
  const pixels=innerWidth*innerHeight*Math.min(devicePixelRatio,1.5)**2;
  const constrained=matchMedia("(pointer: coarse), (prefers-reduced-motion: reduce)").matches ||
    nav.connection?.saveData || (nav.hardwareConcurrency??4)<=4 || (nav.deviceMemory??8)<=4 ||
    (pixels>2600000 && (nav.hardwareConcurrency??4)<12);
  return constrained?"low":"high";
}
const UPDATED = new Date(__BUILD_DATE__).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

function useClimbDriver(active: boolean) {
  useEffect(() => {
    if (!active) return;
    let raf = 0;
    const stops = Array.from(document.querySelectorAll<HTMLElement>("[data-stop]"));
    let mids: number[] = [];
    const measure = () => {
      raf = 0;
      if (!mids.length) return;
      const y = window.scrollY + window.innerHeight * 0.5;
      let s = 0;
      if (y <= mids[0]) s = 0;
      else if (y >= mids[mids.length - 1]) s = mids.length - 1;
      else for (let i = 0; i < mids.length - 1; i++) if (y < mids[i + 1]) { s = i + (y - mids[i]) / (mids[i + 1] - mids[i]); break; }
      emit(s);
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(measure); };
    // Only read layout when a section changes size, not during every camera frame.
    const layout = () => {
      const height = innerHeight, offset = scrollY;
      mids = stops.map(el => {
        const rect = el.getBoundingClientRect();
        return rect.top + offset + Math.min(rect.height, height) * .5;
      });
      on();
    };
    const observer = new ResizeObserver(layout);
    stops.forEach(el => observer.observe(el));
    const header = document.querySelector(".topbar");
    if (header) observer.observe(header);
    layout();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", layout);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", on);
      window.removeEventListener("resize", layout);
      cancelAnimationFrame(raf);
    };
  }, [active]);
}

function useReveal(dep: unknown) {
  useEffect(() => {
    const els = document.querySelectorAll<HTMLElement>(".reveal:not(.in)");
    if (!("IntersectionObserver" in window)) { els.forEach((e) => e.classList.add("in")); return; }
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }),
      { rootMargin: "0px 0px -8% 0px" },
    );
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, [dep]);
}

/* ------------------------------------------------------------------ */
/*  ?shot=<stop>[&og]: a single still of the scene (for the link-preview  */
/*  card and case-study headers). Not linked from the site.             */
/* ------------------------------------------------------------------ */
const SHOT = new URLSearchParams(location.search);
function ShotView({ stop, og }: { stop: number; og: boolean }) {
  useEffect(() => { document.documentElement.classList.add("shot-mode"); }, []);
  return (
    <div className="site">
      <SceneLayer quality="high" jumpTo={stop} onSlow={() => {}} />
      {og && (
        <div className="og-card">
          <span className="sign">KILIMANJARO · LEMOSHO ROUTE · 19,341 FT</span>
          <h1>Steven Kiss</h1>
          <p>Machine learning engineer &amp; researcher</p>
          <span className="og-url">steventkiss.com</span>
        </div>
      )}
    </div>
  );
}

export default function App() {
  if (SHOT.has("shot")) return <ShotView stop={Number(SHOT.get("shot")) || 0} og={SHOT.has("og")} />;
  return <Site />;
}

function Site() {
  const [heli, setHeli] = useState(false);
  const [mode, setMode] = useState<Preference>(preference);
  const [automatic, setAutomatic] = useState<Quality>(automaticQuality);
  const quality = mode==="auto"?automatic:mode;
  const [notice, setNotice] = useState(false);
  const setQuality = (q: Preference) => {
    setMode(q); setNotice(false);
    if(q==="auto")setAutomatic(automaticQuality());
    try { localStorage.setItem(QUALITY_KEY,q) } catch {}
  };
  useClimbDriver(!heli);
  useReveal(heli);
  const toggleHeli = () => { setHeli((h) => !h); window.scrollTo(0, 0); };
  // Content renders after the browser's own hash jump, so honor deep links like /#summit ourselves.
  useEffect(() => {
    const id = decodeURIComponent(location.hash.slice(1));
    if (id) document.getElementById(id)?.scrollIntoView({ behavior: "instant" as ScrollBehavior });
  }, []);

  return (
    <div className="site">
      <a className="skip" href={heli ? "#resume" : "#main"}>Skip to content</a>
      <Header mode={mode} heli={heli} onHeli={toggleHeli} quality={quality} onQuality={setQuality} />
      {heli ? <Resume /> : (
        <>
          <SceneLayer quality={quality} onSlow={() => {
            if(mode==="auto"){setAutomatic("low");setNotice(true)}
          }} />
          {notice && (
            <div className="toast" role="status">
              <span>Switched the 3D to <b>Lite</b> so scrolling stays smooth on this device.</span>
              <button onClick={() => setQuality("high")}>Use Full anyway</button>
              <button aria-label="Dismiss" onClick={() => setNotice(false)}>✕</button>
            </div>
          )}
          <main id="main">
            <Hero onHeli={toggleHeli} />
            {ASCENT.map((z, i) => <ZoneStop key={z.id} zone={z} stop={i + 1} />)}
            <SummitStop onHeli={toggleHeli} />
            <SideCrags />
            <TrailRegister />
            <TrainingLog />
            <BaseCamp />
          </main>
          <Altimeter />
          <TrailMap />
        </>
      )}
    </div>
  );
}

/* ------------------------------- 3D layer ------------------------------- */
function SceneLayer({ quality, onSlow, jumpTo }: { quality: Quality; onSlow: () => void; jumpTo?: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [state, setState] = useState<"loading" | "ready" | "fallback">("loading");
  const slowRef = useRef(onSlow); slowRef.current = onSlow;
  useEffect(() => {
    const canvas = canvasRef.current!;
    setState((s) => (s === "fallback" ? s : "loading"));
    const probe = document.createElement("canvas");
    if (!probe.getContext("webgl2")) { setState("fallback"); return; }
    let scene: import("./scene/MountainScene").MountainScene | undefined;
    let cancelled = false;
    // stills hide the floating 3D labels (the same switch phones use)
    const mobile = jumpTo !== undefined || window.matchMedia("(max-width: 760px), (pointer: coarse)").matches;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const onMove = (e: PointerEvent) => scene?.setPointer((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
    const onStop: Listener = (s) => scene?.setStop(s);
    import("./scene/MountainScene")
      .then(({ MountainScene }) => cancelled ? undefined : MountainScene.create(canvas, { mobile, reducedMotion, quality }))
      .then((created) => {
        if (!created) return;
        if (cancelled) { created.dispose(); return; }
        scene = created;
        driveHooks.route = created.routeStops;
        driveHooks.motion = (on) => created.setMotion(on);
        if (jumpTo !== undefined) scene.jump(jumpTo); else scene.jump(climb.s);
        scene.onFirstFrame = () => setState("ready");
        scene.onSlow = () => slowRef.current();
        scene.onAltitude = (ft) => setAltitude(ft);
        scene.onPosition = (pos) => setTrailPos(pos);
        if (jumpTo === undefined) climb.listeners.add(onStop);
        window.addEventListener("pointermove", onMove, { passive: true });
      })
      .catch(() => setState("fallback"));
    return () => {
      cancelled = true;
      climb.listeners.delete(onStop);
      driveHooks.route = undefined; driveHooks.motion = undefined;
      window.removeEventListener("pointermove", onMove);
      scene?.dispose();
      setAltitude(null);
    };
  }, [quality]);
  return (
    <div className={`scene scene-${state}`} aria-hidden="true">
      <div className="scene-fallback" />
      {/* a fresh canvas per quality level, since a disposed WebGL context can't be reused */}
      <canvas key={quality} ref={canvasRef} />
      <div className="scene-vignette" />
    </div>
  );
}

/* ------------------------------- header ------------------------------- */
function Header({ mode, heli, onHeli, quality, onQuality }: { heli: boolean; onHeli: () => void; mode: Preference; quality: Quality; onQuality: (q: Preference) => void }) {
  return (
    <header className="topbar">
      <div className="wrap topbar-inner">
        <ViewSwitch journey />
        {!heli && (
          <nav aria-label="Sections" className="nav">
            <a href="#shira1">Experience</a>
            <a href="#summit">Summit</a>
            <a href="#crags">Projects</a>
            <a href="#register">Papers/Posters</a>
            <a href="#coursework">Coursework</a>
            <a href="#basecamp">About</a>
          </nav>
        )}
        {!heli && (
          <div className="gfx" role="group" aria-label="3D graphics quality" aria-describedby="gfx-help">
            <span className="gfx-label" aria-hidden="true">3D</span>
            <div className="gfx-track">
              <button aria-pressed={mode==="auto"} onClick={()=>onQuality("auto")}>Auto{mode==="auto"?(quality==="low"?" · Lite":" · Full"):""}</button>
              <button aria-pressed={mode === "high"} onClick={() => onQuality("high")}>Full</button>
              <button aria-pressed={mode === "low"} onClick={() => onQuality("low")}>Lite</button>
            </div>
            <div className="gfx-help" id="gfx-help" role="note">
              <strong>3D graphics</strong><span>Auto selects a starting quality and switches to Lite if movement stays slow.</span>
              <span><b>Full</b>: sharpest view, 14,000 trees, drifting cloud shadows and summit snow.</span>
              <span><b>Lite</b>: lighter scene at 30 fps for older laptops and phones. Same journey, same content.</span>
            </div>
          </div>
        )}
        <button className="heli" onClick={onHeli} aria-pressed={heli}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M3 5h18" /><path d="M12 5v4" /><path d="M5 13a7 4 0 0 1 14 0v2H5z" /><path d="M19 14h3" /><path d="M8 19h8" /><path d="M10 15v4M14 15v4" />
          </svg>
          {heli ? "Back to the trail" : "Heli drop · Résumé"}
        </button>
      </div>
    </header>
  );
}

/* -------------------------------- hero -------------------------------- */
/* "Start the drive": an automated scroll from the trailhead to Shira 1.
   It is paced by distance along the route, not by scroll pixels: the road takes 55% of the scroll
   but 76% of the distance, so pixel pacing made the jeep race and then the hiker crawl, which read
   as a lurch at the drop-off. Any wheel, touch or key press hands control back. */
const DRIVE_MS = 4500;
const driveHooks: { route?: number[]; motion?: (on: boolean) => void } = {};
function driveTo(id: string) {
  const el = document.getElementById(id);
  const stops = Array.from(document.querySelectorAll<HTMLElement>("[data-stop]"));
  if (!el || stops.length < 2) return;
  const pad = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
  const start = window.scrollY;
  const end = Math.max(0, el.getBoundingClientRect().top + start - pad);
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || Math.abs(end - start) < 4) {
    window.scrollTo({ top: end, behavior: "instant" as ScrollBehavior });
    return;
  }

  // scroll ↔ scene stop s, using the same section midpoints as useClimbDriver
  const ih = window.innerHeight;
  const mid = (e: HTMLElement) => { const r = e.getBoundingClientRect(); return r.top + window.scrollY + Math.min(r.height, ih) * 0.5; };
  const m0 = mid(stops[0]), m1 = mid(stops[1]);
  const sOfY = (y: number) => Math.min(1, Math.max(0, (y + ih * 0.5 - m0) / (m1 - m0)));
  const yOfS = (s: number) => m0 + s * (m1 - m0) - ih * 0.5;
  // stop s ↔ distance along the route (stops 0 → 0.55 → 1 sit at distances route[0..2])
  const [d0, dR, d1] = driveHooks.route ?? [0, 0.55, 1];
  const dOfS = (s: number) => (s <= 0.55 ? d0 + (s / 0.55) * (dR - d0) : dR + ((s - 0.55) / 0.45) * (d1 - dR));
  const sOfD = (d: number) => (d <= dR ? (0.55 * (d - d0)) / (dR - d0 || 1) : 0.55 + (0.45 * (d - dR)) / (d1 - dR || 1));
  const dStart = dOfS(sOfY(start)), dEnd = dOfS(sOfY(end));

  // Speed up over the first quarter, cruise, ease into camp over the last quarter.
  const A = 0.25, ease = (t: number) =>
    t < A ? (t * t) / (2 * A * (1 - A)) : t > 1 - A ? 1 - ((1 - t) * (1 - t)) / (2 * A * (1 - A)) : (t - A / 2) / (1 - A);
  let raf = 0;
  let t0 = 0;
  // Scroll snap (styles.css) treats every programmatic step as a scroll that "ended" near a camp
  // and pulls the page back to the snap point: that was the mid-drive stall and jump. Off while driving.
  const root = document.documentElement;
  const snap = root.style.scrollSnapType;
  root.style.scrollSnapType = "none";
  const stop = () => {
    cancelAnimationFrame(raf);
    root.style.scrollSnapType = snap;
    driveHooks.motion?.(false);
    for (const ev of ["wheel", "touchstart", "keydown"]) window.removeEventListener(ev, stop);
  };
  for (const ev of ["wheel", "touchstart", "keydown"]) window.addEventListener(ev, stop, { passive: true });
  const step = (now: number) => {
    const t = Math.min(1, (now - t0) / DRIVE_MS);
    const y = t < 1 ? yOfS(sOfD(dStart + (dEnd - dStart) * ease(t))) : end;
    window.scrollTo({ top: y, behavior: "instant" as ScrollBehavior });
    if (t < 1) raf = requestAnimationFrame(step); else stop();
  };
  driveHooks.motion?.(true); // lighter rendering while moving (switched before the first moving frame)
  // Decode the destination's photos first: lazy images otherwise decode the moment they scroll
  // into view, which stalled a frame mid-drive. Wait at most ~300 ms, then go.
  const imgs = Array.from(el.querySelectorAll("img"));
  imgs.forEach((img) => { img.loading = "eager"; });
  const ready = Promise.all(imgs.map((img) => img.decode().catch(() => {})));
  Promise.race([ready, new Promise((r) => setTimeout(r, 300))]).then(() => {
    t0 = performance.now();
    raf = requestAnimationFrame(step);
  });
}
const onDrive = (e: React.MouseEvent<HTMLAnchorElement>) => { e.preventDefault(); driveTo("shira1"); };

function Hero({ onHeli }: { onHeli: () => void }) {
  return (
    <section className="stop hero" data-stop="0" aria-labelledby="hero-h">
      <div className="wrap">
        <div className="hero-copy">
          <div className="hero-id">
            <img className="avatar" src="/images/avatar.webp" alt="Steven Kiss" width="96" height="96" />
            <span className="sign">LONDOROSSI GATE · 7,380 FT · LEMOSHO ROUTE</span>
          </div>
          <h1 id="hero-h">Steven Kiss</h1>
          <p className="tagline">Machine learning engineer &amp; researcher</p>
          <p className="lede">I fine-tune LLMs into recommenders, build retrieval systems people actually use, and research how language models build knowledge. BS/MS Computer Science at Purdue.</p>
          <ul className="proof" aria-label="Highlights">
            <li><a href="#barranco"><b>1st</b> AI Forge Showcase</a></li>
            <li><a href="#barranco"><b>1st</b> BME Research Symposium</a></li>
          </ul>
          <div className="cta-row">
            <a className="cta primary" href="#shira1" onClick={onDrive}>Start the drive <span aria-hidden="true">↓</span></a>
            <button className="cta" onClick={onHeli}>Heli drop · Résumé</button>
            <a className="cta ghost" href="#summit">Get in touch</a>
          </div>
          <p className="footnote">I reached Uhuru Peak at 6:51 am on January 3, 2026, on the 7-day Lemosho route. This site retraces that climb camp by camp: one camp for each chapter of my career.</p>
        </div>
      </div>
      <a className="scroll-cue" href="#shira1" onClick={onDrive} aria-label="Scroll to start the climb"><span /></a>
    </section>
  );
}

/* -------------------------------- zones -------------------------------- */
function ZoneStop({ zone, stop }: { zone: Zone; stop: number }) {
  return (
    <section id={zone.id} className="stop" data-stop={stop} style={{ ["--accent" as string]: zone.accent }} aria-labelledby={`${zone.id}-h`}>
      <div className="wrap">
        <div className="panel zone-panel reveal">
          <div className="zone-head">
            <span className="mono-label accent">EXPERIENCE · {zone.camp} · {zone.alt}</span>
            <h2 id={`${zone.id}-h`}>{zone.name}</h2>
            <p className="muted">{zone.blurb}</p>
          </div>
          <div className="routes">{zone.routes.map((r) => <RouteCard key={r.org} r={r} />)}</div>
        </div>
      </div>
    </section>
  );
}

function RouteCard({ r }: { r: Route }) {
  return (
    <article className="route">
      <div className="route-head">
        <div>
          <h3>{r.org}</h3>
          <span className="role">{r.role}</span>
        </div>
        <div className="grade" title="Route grade: how hard the problem was">
          <span className="mono-label muted">GRADE</span>
          <span className="grade-chip">{r.grade}</span>
        </div>
      </div>
      <div className="mono-meta"><span>FIRST ASCENT · {r.when}</span><span>{r.where}</span></div>
      <div className="bolts">
        {r.bolts.map((b) => <div key={b.l} className="bolt"><span className="bolt-n">{b.n}</span><span className="bolt-l">{b.l}</span></div>)}
      </div>
      <ul className="pitches">{r.pitches.map((p) => <li key={p}>{p}</li>)}</ul>
      <div className="rack"><span className="mono-label muted">RACK</span>{r.rack.map((t) => <span key={t} className="chip">{t}</span>)}</div>
      {r.photos && (
        <div className="route-photos">
          {r.photos.map((p) => <a key={p.src} href={p.src} target="_blank" rel="noreferrer"><img {...pic(p.src, "(min-width: 1100px) 230px, 45vw")} alt={p.alt} loading="lazy" /></a>)}
        </div>
      )}
      {(r.caseStudy || r.links) && (
        <div className="route-links">
          {r.caseStudy && <a className="case-link" href={r.caseStudy}>Read the case study <span aria-hidden="true">→</span></a>}
          {r.links?.map((l) => <a key={l.href} className="res-link" href={l.href} target="_blank" rel="noreferrer">{l.label}</a>)}
          {r.links && <a className="res-link" href="#register">All papers &amp; posters</a>}
        </div>
      )}
    </article>
  );
}

/* -------------------------------- summit -------------------------------- */
function SummitStop({ onHeli }: { onHeli: () => void }) {
  return (
    <section id="summit" className="stop" data-stop="5" style={{ ["--accent" as string]: "#f2c46d" }} aria-labelledby="summit-h">
      <div className="wrap">
        <div className="panel summit-panel reveal">
          <span className="sign">JAN 3, 2026 · 6:51 AM · UHURU PEAK · 19,341 FT</span>
          <h2 id="summit-h">Sunrise at the top. <span className="dim">For now.</span></h2>
          <p className="lede">We left Barafu around midnight, walked the crater rim past Stella Point, and reached Uhuru at 6:51 am as the sun came up over Mawenzi. Every summit is a camp for the next one. My experience spans LLM fine-tuning, recommender systems, retrieval and RAG, knowledge graphs, and medical imaging.</p>
          <div className="cta-row">
            <a className="cta primary" href={`mailto:${CONTACT.email}`}>Email me</a>
            <a className="cta" href={CONTACT.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
            <a className="cta" href={CONTACT.github} target="_blank" rel="noreferrer">GitHub</a>
            <button className="cta ghost" onClick={onHeli}>Heli drop · Résumé</button>
          </div>
          <p className="mono-label muted">{CONTACT.email}</p>
          <div className="summit-photos">
            <figure><img {...pic("/images/kilimanjaro-summit-sunrise.webp", "(min-width: 1100px) 290px, 45vw")} alt="Climbers on the final push to the summit as the sun rises over the clouds" loading="lazy" /><figcaption>Summit night, just before sunrise</figcaption></figure>
            <figure><img {...pic("/images/kilimanjaro-uhuru-sign.webp", "(min-width: 1100px) 290px, 45vw")} alt="Steven at the Uhuru Peak summit sign" loading="lazy" style={{ objectPosition: "50% 70%" }} /><figcaption>Uhuru Peak, 6:51 am</figcaption></figure>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------ side crags ------------------------------ */
const projectPreviews: Record<string,string> = {
  RepML: "/previews/rep.webp",
  Rebalancer: "/previews/rebalancer.webp",
  DoodleVault: "/previews/doodle.webp",
  "Hanzi Practice App": "/previews/hanzi.webp",
};
function SideCrags() {
  return (
    <section id="crags" className="stop" data-stop="6" style={{ ["--accent" as string]: "#f2a65a" }} aria-labelledby="crags-h">
      <div className="wrap">
        <div className="panel wide reveal">
          <div className="zone-head">
            <span className="mono-label accent">PROJECTS · DESCENT · MILLENNIUM CAMP · 12,959 FT</span>
            <h2 id="crags-h">Side crags</h2>
            <p className="muted">Things I built for fun on rest days, graded like boulder problems: short, hard, and worth another try. Internships and research are on the climb above: <a className="inline-link" href="#shira1" onClick={(e) => { e.preventDefault(); glideToStop(1); }}>see my experience ↑</a></p>
          </div>
          <div className="crag-grid">
            {CRAGS.map((c) => (
              <article key={c.name} className="crag">
                {projectPreviews[c.name] && <a className="trail-thumb" href={c.href ?? projectPreviews[c.name]} target="_blank" rel="noreferrer">
                  <img src={projectPreviews[c.name]} alt={c.name+" preview"} loading="lazy" width="930" height="600" />
                </a>}
                <div className="crag-head"><h3>{c.name}</h3><span className="v-chip">{c.grade}</span></div>
                <span className="mono-label muted">{c.when}</span>
                <p>{c.desc}</p>
                <ul className="crag-points">{c.points.map((p) => <li key={p}>{p}</li>)}</ul>
                <div className="rack">{c.rack.map((t) => <span key={t} className="chip sm">{t}</span>)}</div>
                {c.href && <a className="paper-link" href={c.href} target="_blank" rel="noreferrer">{c.hrefLabel ?? "View the code"} <span aria-hidden="true">↗</span></a>}
                {!c.href && c.private && <span className="mono-label muted crag-private">{c.private.toUpperCase()}</span>}
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function TrailRegister() {
  return (
    <section id="register" className="stop" data-stop="7" style={{ ["--accent" as string]: "#e7c77a" }} aria-labelledby="register-h">
      <div className="wrap">
        <div className="panel wide reveal">
          <div className="zone-head">
            <span className="mono-label accent">PAPERS/POSTERS · MWEKA TRAIL · SIGNED IN ALONG THE WAY</span>
            <h2 id="register-h">Trail register</h2>
            <p className="muted">Papers and posters from research and coursework.</p>
          </div>
          <div className="paper-grid">
            {PAPERS.map((p) => (
              <a key={p.title} className="paper" href={p.href} target="_blank" rel="noreferrer">
                <img className="poster-thumb" src={p.href?.replace("/papers/", "/previews/").replace(".pdf", ".png")} alt="" loading="lazy" />
                <span className="mono-label brown">{p.kind}</span>
                <strong>{p.title}</strong>
                <span className="paper-desc">{p.desc}</span>
                <span className="paper-link">Read PDF →</span>
              </a>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------ coursework ------------------------------ */
function TrainingLog() {
  return (
    <section id="coursework" className="stop" data-stop="8" style={{ ["--accent" as string]: "#a9d2f0" }} aria-labelledby="coursework-h">
      <div className="wrap">
        <div className="panel wide reveal">
          <div className="zone-head">
            <span className="mono-label accent">THROUGH THE RAINFOREST · TRAINING LOG</span>
            <h2 id="coursework-h">Coursework</h2>
            <p className="muted">Every CS, math and statistics course on my transcript, with grades. Concentration in Machine Intelligence.</p>
          </div>
          <div className="gpa-row">
            <div className="gpa"><span className="gpa-n">{GPA}</span><span className="mono-label muted">CUMULATIVE GPA</span></div>
          </div>
          <div className="course-groups">
            {COURSE_GROUPS.map((g) => (
              <div key={g.name} className="course-group">
                <h3>{g.name}</h3>
                <ul>
                  {g.courses.map((c) => {
                    const pending = !/^[A-F][+-]?$/.test(c.grade);
                    return (
                      <li key={c.code + c.title}>
                        <span className="course-code">{c.code}{c.grad && <span className="grad-tag">GRAD</span>}</span>
                        <span className="course-title">{c.title}</span>
                        <span className={`course-grade${pending ? " pending" : ""}`}>{c.grade}</span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------- base camp ------------------------------- */
function BaseCamp() {
  const [sel, setSel] = useState(HOBBIES[0].id);
  const [picIdx, setPicIdx] = useState(0);
  const hobby = HOBBIES.find((h) => h.id === sel) ?? HOBBIES[0];
  const photo = hobby.photos[Math.min(picIdx, hobby.photos.length - 1)];
  const choose = (id: string) => { setSel(id); setPicIdx(0); };
  return (
    <section id="basecamp" className="stop" data-stop="9" style={{ ["--accent" as string]: "#e7c77a" }} aria-labelledby="basecamp-h">
      <div className="wrap">
        <div className="panel wide reveal">
          <div className="about">
            <div className="zone-head">
              <span className="mono-label accent">DAY 7 · MWEKA GATE · 5,381 FT · ABOUT ME</span>
              <h2 id="basecamp-h">Off the clock</h2>
              <div className="about-row">
                <img className="portrait" {...pic("/images/portrait-longs-peak.webp", "150px")} alt="Steven Kiss smiling in hiking gear with Longs Peak behind him" loading="lazy" />
                <p>Hi, I'm Steven, and you just walked through my machine learning journey. A little more about me: I'm a born-and-raised Coloradan with a Hungarian dad who had me on skis before I could walk and on a mountain bike by third grade, a mom who went to IU (yes, Purdue's rival; we've made our peace with it), and a super smart older sister, now doing a biophysics PhD at UC Berkeley, who has always pushed me, and who I've loved pushing right back so we both keep getting better. I've always loved the mountains and the peace that comes from spending time outside in them.</p>
              </div>
            </div>
            <div className="gear">
              <div role="group" aria-label="Hobbies" className="gear-row">
                {HOBBIES.map((h) => (
                  <button key={h.id} className={`gear-btn${h.id === sel ? " on" : ""}`} aria-pressed={h.id === sel} onClick={() => choose(h.id)}>{h.title}</button>
                ))}
              </div>
              <div className="gear-panel" aria-live="polite">
                <div className="gear-media">
                  {photo ? (
                    // the whole photo is always shown (never cropped); a blurred copy fills the frame behind it
                    <div className="gear-frame" key={photo.src} style={{ backgroundImage: `url(${photo.src.replace(/\.webp$/, "-480.webp")})` }}>
                      <img {...pic(photo.src, "(min-width: 1100px) 460px, 90vw")} alt={`Steven ${hobby.title.toLowerCase()}`} loading="lazy" />
                    </div>
                  ) : (
                    <div className="gear-nophoto" aria-hidden="true">{hobby.title}</div>
                  )}
                  {hobby.photos.length > 1 && (
                    <div className="thumbs" role="group" aria-label={`${hobby.title} photos`}>
                      {hobby.photos.map((p, i) => (
                        <button key={p.src} className={`thumb${i === picIdx ? " on" : ""}`} aria-pressed={i === picIdx} aria-label={`Photo ${i + 1} of ${hobby.photos.length}`} onClick={() => setPicIdx(i)}>
                          <img {...pic(p.src, "64px")} alt="" loading="lazy" style={{ objectPosition: p.focus ?? "50% 30%" }} />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <div className="gear-text">
                  <h3>{hobby.title}</h3>
                  <p>{hobby.text}</p>
                  <div className="rack">{hobby.spots.map((s) => <span key={s} className="spot">{s}</span>)}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <footer className="foot">
        <div className="wrap foot-inner">
          <span className="mono-label muted">© {new Date().getFullYear()} Steven Kiss · <time dateTime={__BUILD_DATE__}>Last updated {UPDATED}</time></span>
          <a className="mono-label" href="#main">↑ Back to the trailhead</a>
          <p className="credit">
            Terrain &amp; satellite imagery: <a href="https://skfb.ly/6UsZJ" target="_blank" rel="noreferrer">“Mount Kilimanjaro, Tanzania, Africa 3D”</a> by Nate Loper,
            licensed under <a href="http://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>. Adapted into a height map with a procedural extension of the lower slopes.
          </p>
        </div>
      </footer>
    </section>
  );
}

/* ------------------------------- altimeter ------------------------------- */
// The 3D scene reports the jeep's / hiker's real elevation; without WebGL we interpolate the camp elevations.
const altitude = { ft: null as number | null, listeners: new Set<(ft: number | null) => void>() };
function setAltitude(ft: number | null) { altitude.ft = ft; altitude.listeners.forEach((l) => l(ft)); }

function Altimeter() {
  // Hot path: the number, bar and dot are written straight to the DOM (no React re-render per frame).
  const num = useRef<HTMLSpanElement>(null), fill = useRef<HTMLDivElement>(null), dot = useRef<HTMLDivElement>(null);
  const [nameIdx, setNameIdx] = useState(Math.round(climb.s));
  useEffect(() => {
    let lastFt = -1;
    const paint = () => {
      const s = climb.s, i = Math.min(Math.floor(s), STOP_ALT.length - 2), f = s - i;
      const ft = Math.round(altitude.ft ?? STOP_ALT[i] + (STOP_ALT[i + 1] - STOP_ALT[i]) * f);
      if (ft === lastFt) return;
      lastFt = ft;
      const pct = `${Math.max(0, Math.min(100, ((ft - 5381) / (19341 - 5381)) * 100))}%`;
      if (num.current) num.current.textContent = ft.toLocaleString("en-US");
      if (fill.current) fill.current.style.height = pct;
      if (dot.current) dot.current.style.bottom = pct;
    };
    const onStop: Listener = (v) => { setNameIdx((n) => (n === Math.round(v) ? n : Math.round(v))); if (altitude.ft === null) paint(); };
    const onAlt = () => paint();
    climb.listeners.add(onStop); altitude.listeners.add(onAlt); paint();
    return () => { climb.listeners.delete(onStop); altitude.listeners.delete(onAlt); };
  }, []);
  return (
    <div className="altimeter" aria-hidden="true">
      <div className="alt-track"><div className="alt-fill" ref={fill} /><div className="alt-dot" ref={dot} /></div>
      <div className="alt-read"><span className="alt-num" ref={num} /><span className="alt-unit">FT</span><span className="alt-band">{STOP_NAME[nameIdx] ?? STOP_NAME[0]}</span></div>
    </div>
  );
}

/* ------------------------------- heli drop ------------------------------- */
const RESUME_PDF = "/resume/Steven-Kiss-Resume.pdf";

function Resume() {
  return (
    <main id="resume" className="resume">
      <div className="resume-inner">
        <div className="resume-bar">
          <div className="stack-10">
            <span className="mono-label brown">HELI DROP · LAST UPDATED {UPDATED.toUpperCase()}</span>
            <h1>Résumé</h1>
          </div>
          <div className="resume-actions">
            <a className="r-btn primary" href={RESUME_PDF} download>Download PDF</a>
            <a className="r-btn" href={RESUME_PDF} target="_blank" rel="noreferrer">Open in new tab</a>
            <a className="r-btn" href={`mailto:${CONTACT.email}`}>Email me</a>
          </div>
        </div>
        <details className="text-resume"><summary>Read as text</summary>
          <h2>Steven Kiss</h2><p>Purdue University · BS/MS Computer Science · {GPA} GPA</p>
          {ZONES.flatMap(z=>z.routes).reverse().map(r=><article key={r.org}><h3>{r.org} · {r.role}</h3><p>{r.when} · {r.where}</p><ul>{r.pitches.map(t=><li key={t}>{t}</li>)}</ul></article>)}
          <h2>Projects</h2>{CRAGS.map(c=><p key={c.name}><b>{c.name}</b> · {c.desc}</p>)}
        </details>
        <a className="resume-sheet" href={RESUME_PDF} target="_blank" rel="noreferrer">
          <img src="/resume/resume.webp" width="1870" height="2420"
            alt="Steven Kiss résumé: BS/MS Computer Science at Purdue; Ibotta ML intern; Kimberly-Clark data science intern; research at MI.N.DS, AI Forge and TMIC labs. Open the PDF for the full text." />
        </a>
      </div>
    </main>
  );
}

/* ------------------------------- mini trail map ------------------------------- */
type TrailPos = { x: number; z: number; asc: number; desc: number };
const trailPos = { v: null as TrailPos | null, listeners: new Set<(p: TrailPos | null) => void>() };
function setTrailPos(p: TrailPos | null) { trailPos.v = p; trailPos.listeners.forEach((l) => l(p)); }

interface RouteData { camps: { id: string; label: string; x: number; z: number }[]; road: [number, number][]; ascent: [number, number][]; descent: [number, number][] }
// which page section each camp on the map jumps to
// Map dots → the page stop where the 3D scene shows that camp (data-stop index). Pass-through
// points (Lava Tower, Karanga) aren't dots: they have no stop of their own.
const CAMP_STOP: Record<string, number> = {
  londorossi: 0, shira1: 1, shira2: 2, barranco: 3, barafu: 4, uhuru: 5, millennium: 6, mweka: 9,
};

/** Glide to page stop i: the same scroll position the climb driver maps to s = i exactly. */
function glideToStop(i: number) {
  const el = document.querySelector<HTMLElement>(`[data-stop="${i}"]`);
  if (!el) return;
  const ih = window.innerHeight, r = el.getBoundingClientRect();
  const max = document.documentElement.scrollHeight - ih;
  const end = Math.max(0, Math.min(max, r.top + window.scrollY + Math.min(r.height, ih) * 0.5 - ih * 0.5));
  const start = window.scrollY, dist = end - start;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || Math.abs(dist) < 4) {
    window.scrollTo({ top: end, behavior: "instant" as ScrollBehavior });
    return;
  }
  // Scroll snap would pull a programmatic glide to the nearest camp mid-way: pause it while moving.
  const root = document.documentElement, snap = root.style.scrollSnapType;
  root.style.scrollSnapType = "none";
  const ms = Math.min(2600, Math.max(900, 700 + Math.abs(dist) * 0.25));
  const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  let raf = 0;
  const t0 = performance.now();
  const stop = () => {
    cancelAnimationFrame(raf);
    root.style.scrollSnapType = snap;
    for (const ev of ["wheel", "touchstart", "keydown"]) window.removeEventListener(ev, stop);
  };
  for (const ev of ["wheel", "touchstart", "keydown"]) window.addEventListener(ev, stop, { passive: true });
  const step = (now: number) => {
    const t = Math.min(1, (now - t0) / ms);
    window.scrollTo({ top: start + dist * ease(t), behavior: "instant" as ScrollBehavior });
    if (t < 1) raf = requestAnimationFrame(step); else stop();
  };
  raf = requestAnimationFrame(step);
}

function TrailMap() {
  const [expanded,expand]=useState(false);
  const [chapter, setChapter] = useState("");
  const [route, setRoute] = useState<RouteData | null>(null);
  const me = useRef<SVGCircleElement>(null), asc = useRef<SVGPathElement>(null), desc = useRef<SVGPathElement>(null);
  useEffect(() => { fetch(`${import.meta.env.BASE_URL}terrain/route.json`).then((r) => r.json()).then(setRoute).catch(() => {}); }, []);
  // static geometry is built once; only the marker and the walked-route dash change, written directly to the SVG
  const geo = useMemo(() => {
    if (!route) return null;
    const all = [...route.road, ...route.ascent, ...route.descent], pad = 14;
    const x0 = Math.min(...all.map((p) => p[0])) - pad, x1 = Math.max(...all.map((p) => p[0])) + pad;
    const z0 = Math.min(...all.map((p) => p[1])) - pad, z1 = Math.max(...all.map((p) => p[1])) + pad;
    const line = (pts: [number, number][]) => pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join("");
    return { view: `${x0} ${z0} ${x1 - x0} ${z1 - z0}`, road: line(route.road), ascent: line(route.ascent), descent: line(route.descent) };
  }, [route]);
  useEffect(() => {
    if (!geo) return;
    const paint = (p: TrailPos | null) => {
      if (!p) return;
      me.current?.setAttribute("cx", p.x.toFixed(1)); me.current?.setAttribute("cy", p.z.toFixed(1)); me.current?.setAttribute("visibility", "visible");
      asc.current?.setAttribute("stroke-dasharray", `${p.asc.toFixed(3)} 1`);
      desc.current?.setAttribute("stroke-dasharray", `${p.desc.toFixed(3)} 1`);
    };
    trailPos.listeners.add(paint); paint(trailPos.v);
    return () => { trailPos.listeners.delete(paint); };
  }, [geo]);
  if (!route || !geo) return null;
  const sectionId = (i: number) => document.querySelector<HTMLElement>(`[data-stop="${i}"]`)?.id || "main";
  return (
    <nav className={expanded?"trailmap expanded":"trailmap"} aria-label="Trail map: jump to a camp">
      <button className="map-toggle" aria-expanded={expanded} onClick={()=>expand(!expanded)}>{expanded?"Close map ×":"Map ↗"}</button>
      <span className="trailmap-title">{chapter || "LEMOSHO ROUTE"}</span>
      <svg viewBox={geo.view} role="group" aria-label="Map of the route up Kilimanjaro">
        <circle cx={0} cy={0} r={13} className="tm-crater" />
        <path d={geo.road} className="tm-road" />
        <path d={geo.descent} className="tm-todo" pathLength={1} />
        <path d={geo.descent} className="tm-desc" pathLength={1} strokeDasharray="0 1" ref={desc} />
        <path d={geo.ascent} className="tm-todo" pathLength={1} />
        <path d={geo.ascent} className="tm-asc" pathLength={1} strokeDasharray="0 1" ref={asc} />
        {route.camps.filter((c) => c.id in CAMP_STOP).map((c) => (
          <a key={c.id} href={`#${sectionId(CAMP_STOP[c.id])}`} onClick={(e) => { e.preventDefault(); expand(false); glideToStop(CAMP_STOP[c.id]); }} onMouseEnter={() => setChapter(chapters[CAMP_STOP[c.id]])} onMouseLeave={() => setChapter("")}
            onFocus={() => setChapter(chapters[CAMP_STOP[c.id]])} onBlur={() => setChapter("")}
            aria-label={chapters[CAMP_STOP[c.id]]+" · "+c.label}>
            <title>{chapters[CAMP_STOP[c.id]]} · {c.label}</title>
            <circle cx={c.x} cy={c.z} r={11} className="tm-hit" />
            <circle cx={c.x} cy={c.z} r={c.id === "uhuru" ? 5.5 : 4} className={`tm-camp${c.id === "uhuru" ? " summit" : ""}`} />
          </a>
        ))}
        <circle ref={me} cx={0} cy={0} r={6.5} className="tm-me" visibility="hidden" />
      </svg>
    </nav>
  );
}
