import { StrictMode, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { CASES, CASE_ORDER, type CaseStudy } from "./content";
import "../styles.css";
import "./case.css";
import { initAnalytics } from "../analytics";

const id = (document.body.dataset.case ?? "ibotta") as CaseStudy["id"];
const c = CASES[id];

function CasePage() {
  useEffect(() => { document.getElementById(location.hash.slice(1))?.scrollIntoView({behavior: "instant"}); }, []);
  const i = CASE_ORDER.indexOf(id), next = CASES[CASE_ORDER[(i + 1) % CASE_ORDER.length]];
  return (
    <div className="cs" style={{ ["--accent" as string]: c.accent }}>
      <a className="skip" href="#cs-main">Skip to content</a>
      <header className="topbar">
        <div className="wrap topbar-inner">
          <a href="/?view=compact" className="brand">
            <svg width="28" height="28" viewBox="0 0 34 34" aria-hidden="true">
              <path d="M2 30 L13 10 L18 17 L22 12 L32 30 Z" fill="none" stroke="#f2c46d" strokeWidth="2.2" strokeLinejoin="round" />
              <path d="M11 14 L13 10 L15.5 13.5" fill="none" stroke="#f3efe6" strokeWidth="2.2" strokeLinejoin="round" />
            </svg>
            <span>STEVEN KISS</span>
          </a>
          <a className="cs-back" href="/#experience">← Experience</a>
        </div>
      </header>
      <div className="cs-hero" style={{ backgroundImage: `url(${c.hero})` }}>
        <div className="wrap cs-hero-inner">
          <span className="sign">{c.camp}</span>
          <span className="cs-org">{c.org} · {c.role}</span>
          <h1>{c.title}</h1>
          <p className="cs-lede">{c.lede}</p>
          <span className="cs-when">{c.when}</span>
        </div>
      </div>
      <main id="cs-main" className="wrap cs-main">
        <nav className="study-nav" aria-label="Case study"><a href="#approach">Try the example ↓</a><a href="#challenge">Problem</a><a href="#results">Results</a>{id!=="ibotta" && <a href={id==="chipt"?"/papers/rag-chipt-poster.pdf":"/papers/medical-imaging-poster.pdf"}>Poster PDF</a>}{id==="chipt" && <a href="#presentation">Watch the talk</a>}</nav>
        {c.body}
        <section className="cs-section" aria-labelledby="stack-h">
          <span className="cs-kicker">TECH STACK</span>
          <h2 id="stack-h">Tools</h2>
          <div className="rack">{c.stack.map((t) => <span key={t} className="chip">{t}</span>)}</div>
        </section>
        <nav className="cs-next" aria-label="More case studies">
          <a href={`/work/${next.id}/`}><span className="cs-kicker">NEXT CASE STUDY</span><strong>{next.org}</strong><span>{next.title} →</span></a>
          <a href={`/climb/#${c.back}`}><span className="cs-kicker">OR</span><strong>Back to the climb</strong><span>Return to the trail →</span></a>
        </nav>
      </main>
      <footer className="foot"><div className="wrap foot-inner"><span className="mono-label muted">© {new Date().getFullYear()} Steven Kiss · steventkiss.com</span><a className="mono-label" href="mailto:steventkiss@gmail.com">steventkiss@gmail.com</a></div></footer>
    </div>
  );
}

initAnalytics();
createRoot(document.getElementById("root")!).render(<StrictMode><CasePage /></StrictMode>);
