import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  BANDS, CONTACT, CRAGS, HOBBIES, PAPERS, SUMMIT_FT, TRAILHEAD_FT, ZONES,
  type Route, type Zone,
} from "./data";

const fmtFt = (n: number) => Math.round(n).toLocaleString("en-US");

/* ---------- altitude from scroll position (top of page = summit) ---------- */
function useAltitude() {
  const [alt, setAlt] = useState(TRAILHEAD_FT);
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const f = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 1;
      setAlt(SUMMIT_FT - f * (SUMMIT_FT - TRAILHEAD_FT));
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);
  return alt;
}

/* ---------- fade cards in as they enter the viewport ---------- */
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

export default function App() {
  const [heli, setHeli] = useState(false);
  const alt = useAltitude();
  const started = useRef(false);
  useReveal(heli);

  // The climb starts at the trailhead: open scrolled to the bottom unless a #hash was requested.
  useLayoutEffect(() => {
    if (location.hash) return;
    const toBottom = () => { if (!started.current) window.scrollTo(0, document.documentElement.scrollHeight); };
    toBottom();
    const markStarted = () => { started.current = true; };
    window.addEventListener("wheel", markStarted, { once: true, passive: true });
    window.addEventListener("touchstart", markStarted, { once: true, passive: true });
    window.addEventListener("keydown", markStarted, { once: true });
    document.fonts?.ready.then(toBottom);
    window.addEventListener("load", toBottom, { once: true });
  }, []);

  const toggleHeli = () => {
    started.current = true;
    setHeli((h) => !h);
    window.scrollTo(0, 0);
  };

  return (
    <div className="site">
      <a className="skip" href={heli ? "#resume" : "#summit"}>Skip to content</a>
      <Header heli={heli} onHeli={toggleHeli} />
      {heli ? <Resume /> : (
        <main id="main">
          <Summit />
          <div id="route">
            {ZONES.map((z, i) => <ZoneBand key={z.id} zone={z} prevBg={i === 0 ? "#16213a" : ZONES[i - 1].bg} />)}
          </div>
          <SideCrags />
          <BaseCamp />
          <Altimeter alt={alt} />
        </main>
      )}
    </div>
  );
}

/* ------------------------------- header ------------------------------- */
function Header({ heli, onHeli }: { heli: boolean; onHeli: () => void }) {
  return (
    <header className="topbar">
      <div className="wrap topbar-inner">
        <a href="#summit" className="brand" onClick={heli ? onHeli : undefined}>
          <svg width="30" height="30" viewBox="0 0 34 34" aria-hidden="true">
            <path d="M2 30 L13 10 L18 17 L22 12 L32 30 Z" fill="none" stroke="#f2c46d" strokeWidth="2.2" strokeLinejoin="round" />
            <path d="M11 14 L13 10 L15.5 13.5" fill="none" stroke="#f3efe6" strokeWidth="2.2" strokeLinejoin="round" />
          </svg>
          <span>STEVEN KISS</span>
        </a>
        {!heli && (
          <nav aria-label="Route" className="nav">
            <a href="#summit">Summit</a>
            <a href="#route">The Route</a>
            <a href="#crags">Side Crags</a>
            <a href="#basecamp">Base Camp</a>
          </nav>
        )}
        <button className="heli" onClick={onHeli} aria-pressed={heli}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M3 5h18" /><path d="M12 5v4" /><path d="M5 13a7 4 0 0 1 14 0v2H5z" /><path d="M19 14h3" /><path d="M8 19h8" /><path d="M10 15v4M14 15v4" />
          </svg>
          {heli ? "Back to the trail" : "Heli drop"}
        </button>
      </div>
    </header>
  );
}

/* ------------------------------- summit ------------------------------- */
function Summit() {
  return (
    <section id="summit" className="summit">
      <svg className="stars" viewBox="0 0 1440 520" preserveAspectRatio="none" aria-hidden="true">
        {[[120,60,1.4],[300,120,1],[460,40,1.6],[640,90,1],[820,30,1.3],[980,110,1],[1150,55,1.5],[1320,95,1.1],[1400,30,1],[220,190,1],[1060,180,1],[560,160,0.9],[760,200,0.8]].map(([x,y,r]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill="#fff" />
        ))}
      </svg>
      <div className="wrap summit-inner">
        <div className="sign"><span>UHURU PEAK</span><span aria-hidden="true">·</span><span>19,341 FT</span><span aria-hidden="true">·</span><span>5,895 M</span></div>
        <h1>Steven Kiss</h1>
        <p className="lede">I'm an ML engineer and researcher finishing a BS/MS in CS at Purdue. My path runs from Colorado trailheads to LLM research. This site follows the same route I took up Kilimanjaro: five climate zones, one camp for each stage of my career.</p>
        <div className="summit-row">
          <div className="objective">
            <span className="mono-label gold">NEXT OBJECTIVE</span>
            <strong>Summer 2027 · ML / Research internship</strong>
            <span className="muted">Recommender systems, retrieval, knowledge graphs, LLM fine-tuning.</span>
          </div>
          <div className="pill-row">
            <a className="pill" href={`mailto:${CONTACT.email}`}>Email me</a>
            <a className="pill" href={CONTACT.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
            <a className="pill" href={CONTACT.github} target="_blank" rel="noreferrer">GitHub</a>
          </div>
        </div>
      </div>
      <svg className="kibo" viewBox="0 0 1440 300" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 300 L0 210 L180 170 L360 190 L520 140 L640 160 L760 120 L900 150 L1080 110 L1240 150 L1440 130 L1440 300 Z" fill="#3c2c4a" opacity="0.85" />
        <path d="M0 300 L0 250 L240 205 L430 150 L560 98 L640 70 L700 58 L900 56 L960 66 L1040 100 L1190 160 L1340 200 L1440 215 L1440 300 Z" fill="#16213a" />
        <path d="M640 70 L700 58 L760 57 L742 72 L718 66 L690 78 L668 72 Z" fill="#e8eef5" />
        <path d="M800 57 L900 56 L960 66 L930 74 L905 66 L872 76 L846 66 L818 70 Z" fill="#e8eef5" />
        <path d="M698 58 L698 30" stroke="#f2c46d" strokeWidth="2" />
        <path className="flag" d="M698 30 L716 36 L698 42 Z" fill="#f2c46d" />
      </svg>
    </section>
  );
}

/* -------------------------------- zones -------------------------------- */
function Ridge({ d, fill, bg }: { d: string; fill: string; bg: string }) {
  return (
    <svg className="ridge" viewBox="0 0 1440 90" preserveAspectRatio="none" aria-hidden="true" style={{ background: bg }}>
      <path d={d} fill={fill} />
    </svg>
  );
}

function ZoneBand({ zone, prevBg }: { zone: Zone; prevBg: string }) {
  return (
    <section id={zone.id} className="zone" style={{ background: zone.bg, ["--accent" as string]: zone.accent }} aria-labelledby={`${zone.id}-h`}>
      <Ridge d={zone.ridge} fill={zone.bg} bg={prevBg} />
      <div className="wrap zone-inner">
        <div className="rail">
          <div className="rail-line" aria-hidden="true" />
          <div className="rail-text">
            <span className="mono-label accent">{zone.alt}</span>
            <span className="mono-label muted">{zone.camp}</span>
            <h2 id={`${zone.id}-h`}>{zone.name}</h2>
            <p className="muted">{zone.blurb}</p>
          </div>
        </div>
        <div className="routes">
          {zone.routes.map((r) => <RouteCard key={r.org} r={r} />)}
        </div>
      </div>
    </section>
  );
}

function RouteCard({ r }: { r: Route }) {
  return (
    <article className="card route reveal">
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
        {r.bolts.map((b) => (
          <div key={b.l} className="bolt"><span className="bolt-n">{b.n}</span><span className="bolt-l">{b.l}</span></div>
        ))}
      </div>
      <ul className="pitches">{r.pitches.map((p) => <li key={p}>{p}</li>)}</ul>
      <div className="rack"><span className="mono-label muted">RACK</span>{r.rack.map((t) => <span key={t} className="chip">{t}</span>)}</div>
    </article>
  );
}

/* ------------------------------ side crags ------------------------------ */
function SideCrags() {
  return (
    <section id="crags" className="crags" aria-labelledby="crags-h">
      <Ridge d="M0 90 L0 70 L140 50 L260 64 L380 30 L470 52 L620 44 L760 66 L880 36 L1010 58 L1150 28 L1290 50 L1440 40 L1440 90 Z" fill="#1d1a14" bg="#12261c" />
      <div className="wrap stack-40">
        <div className="section-head">
          <span className="mono-label orange">OFF-ROUTE</span>
          <h2 id="crags-h">Side crags</h2>
          <p className="muted">Projects I built for fun on rest days. Each is graded like a boulder problem: short, hard, and worth another try.</p>
        </div>
        <div className="crag-grid">
          {CRAGS.map((c) => (
            <article key={c.name} className="card crag reveal">
              <div className="crag-head"><h3>{c.name}</h3><span className="v-chip">{c.grade}</span></div>
              <p>{c.desc}</p>
              <div className="rack">{c.rack.map((t) => <span key={t} className="chip sm">{t}</span>)}</div>
            </article>
          ))}
        </div>
        <div className="register">
          <div className="register-head">
            <h3>Trail register</h3>
            <span className="muted">Papers and posters from research and coursework, signed in along the way.</span>
          </div>
          <div className="paper-grid">
            {PAPERS.map((p) => (
              <a key={p.title} className="paper reveal" href={p.href} target="_blank" rel="noreferrer">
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

/* ------------------------------- base camp ------------------------------- */
function BaseCamp() {
  const [sel, setSel] = useState(HOBBIES[0].id);
  const hobby = HOBBIES.find((h) => h.id === sel) ?? HOBBIES[0];
  return (
    <section id="basecamp" className="basecamp" aria-labelledby="basecamp-h">
      <Ridge d="M0 90 L0 60 C 200 40, 380 72, 560 52 C 760 30, 940 66, 1120 48 C 1260 36, 1360 50, 1440 44 L1440 90 Z" fill="#2b2216" bg="#1d1a14" />
      <div className="wrap base-inner">
        <div className="base-intro">
          <span className="mono-label gold">2,600 – 6,000 FT · CULTIVATION ZONE</span>
          <h2 id="basecamp-h">Base camp</h2>
          <p>I grew up in Colorado with a Hungarian dad who got me on skis before I could walk and on a mountain bike by third grade. The mountains taught me to break a big objective into pitches and keep moving. I bring that to ML work too: tight evaluation, honest baselines, one step at a time.</p>
          <a className="climb-btn" href="#summit">↑ Start the climb</a>
        </div>
        <div className="gear">
          <div>
            <h3>The gear wall</h3>
            <span className="muted">Pick something off the wall.</span>
          </div>
          <div role="group" aria-label="Hobbies" className="gear-row">
            {HOBBIES.map((h) => (
              <button key={h.id} className={`gear-btn${h.id === sel ? " on" : ""}`} aria-pressed={h.id === sel} onClick={() => setSel(h.id)}>{h.title}</button>
            ))}
          </div>
          <div className="gear-panel" aria-live="polite">
            <img key={hobby.photo} src={hobby.photo} alt={`Steven ${hobby.title.toLowerCase()}`} loading="lazy" width="1400" height="1050" />
            <div className="gear-text">
              <h4>{hobby.title}</h4>
              <p>{hobby.text}</p>
              <div className="rack">{hobby.spots.map((s) => <span key={s} className="spot">{s}</span>)}</div>
            </div>
          </div>
        </div>
      </div>
      <footer className="foot">
        <div className="wrap foot-inner">
          <span className="mono-label muted">TRAILHEAD · ELEV. 2,600 FT · YOU ARE HERE</span>
          <span className="mono-label muted">© {new Date().getFullYear()} Steven Kiss</span>
        </div>
      </footer>
    </section>
  );
}

/* ------------------------------- altimeter ------------------------------- */
function Altimeter({ alt }: { alt: number }) {
  const band = BANDS.find((b) => alt <= b.top) ?? BANDS[BANDS.length - 1];
  const pct = ((alt - TRAILHEAD_FT) / (SUMMIT_FT - TRAILHEAD_FT)) * 100;
  const atBase = alt < TRAILHEAD_FT + 300;
  return (
    <>
      <div className="altimeter" aria-hidden="true">
        <div className="alt-track"><div className="alt-fill" style={{ height: `${pct}%` }} /><div className="alt-dot" style={{ bottom: `${pct}%` }} /></div>
        <div className="alt-read"><span className="alt-num">{fmtFt(alt)}</span><span className="alt-unit">FT</span><span className="alt-band">{band.name}</span></div>
      </div>
      <a href="#summit" className={`scroll-hint${atBase ? " show" : ""}`} tabIndex={atBase ? 0 : -1}>
        <span className="hint-arrow" aria-hidden="true">↑</span> Scroll up to climb
      </a>
    </>
  );
}

/* ------------------------------- heli drop ------------------------------- */
function Resume() {
  const routes = ZONES.flatMap((z) => z.routes);
  return (
    <main id="resume" className="resume">
      <div className="resume-inner">
        <div className="stack-10">
          <span className="mono-label brown">HELI DROP · THE 60-SECOND VERSION</span>
          <h1>Steven Kiss</h1>
          <p className="resume-sub">BS/MS Computer Science, Purdue University · BS Dec 2026, MS Dec 2027 · GPA 3.91</p>
          <div className="resume-links">
            <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
            <a href={CONTACT.linkedin} target="_blank" rel="noreferrer">linkedin.com/in/steven-kiss</a>
            <a href={CONTACT.github} target="_blank" rel="noreferrer">github.com/StevenKiss</a>
          </div>
        </div>
        <section>
          <h2>Experience</h2>
          {routes.map((r) => (
            <div key={r.org} className="resume-item">
              <div className="resume-row"><strong>{r.org} — {r.role}</strong><span className="mono-meta dark">{r.when} · {r.where}</span></div>
              <ul>{r.pitches.map((p) => <li key={p}>{p}</li>)}</ul>
            </div>
          ))}
        </section>
        <section>
          <h2>Projects &amp; papers</h2>
          {CRAGS.map((c) => <div key={c.name} className="resume-row tight"><strong>{c.name}</strong><span>{c.desc}</span></div>)}
          {PAPERS.map((p) => <div key={p.title} className="resume-row tight"><a href={p.href} target="_blank" rel="noreferrer"><strong>{p.title}</strong></a><span>{p.kind.toLowerCase()}</span></div>)}
        </section>
      </div>
    </main>
  );
}
