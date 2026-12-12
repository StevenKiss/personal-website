import { Practice, Sketch } from "./Samples";
import { Ascent } from "./Ascent";
import { useState, useRef, useEffect } from "react";
import {
  CONTACT,
  CRAGS,
  PAPERS,
  ZONES,
  HOBBIES,
  GPA,
  COURSE_GROUPS,
  type Crag,
} from "./data";
import { pic } from "./img";
import { Explorer } from "./Explorer";

const pdf = "/resume/Steven-Kiss-Resume.pdf";
const paths = {
  arrow: "M4 12h16m-7-7 7 7-7 7",
  out: "M5 19 19 5M6 5h13v13",
  mail: "M2 5h20v14H2z M2 6l10 8 10-8",
  mountain: "M1 19 10 4l5 8 3-5 5 12H1M6 11l4 2 3-3",
  trophy:
    "M6 3h12v6q0 6-6 7-6-1-6-7zM6 5H2q0 7 5 7m11-7h4q0 7-5 7m-5 4v5m-5 0h10",
  bars: "M4 20v-5m5 5V9m5 11V5m5 15V2",
  docs: "M6 3h12v15H6zM3 7v14h12M9 7h6m-6 4h6m-6 3h3",
};
function Icon({ name = "arrow" }: { name?: keyof typeof paths }) {
  return (
    <svg
      width="19"
      height="19"
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}
function Social() {
  return (
    <div className="social">
      <a href={CONTACT.github}>
        GitHub <Icon name="out" />
      </a>
      <a href={CONTACT.linkedin}>
        LinkedIn <Icon name="out" />
      </a>
      <a href={"mailto:" + CONTACT.email}>
        <Icon name="mail" /> Email
      </a>
    </div>
  );
}
function Header({ compact, toggle }: { compact: boolean; toggle: () => void }) {
  const [open, set] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  return (
    <header
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          set(false);
          trigger.current?.focus();
        }
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) set(false);
      }}
    >
      <div className="frame head">
        <a href="#top" className="logo" onClick={() => set(false)}>
          <Icon name="mountain" />
          Steven Kiss
        </a>
        <button
          ref={trigger}
          aria-expanded={open}
          aria-controls="links"
          className="menu"
          onClick={() => set(!open)}
        >
          {open ? "Close ×" : "Menu ☰"}
        </button>
        <nav
          id="links"
          aria-label="Main"
          className={open ? "open" : ""}
          onClick={() => set(false)}
        >
          {["Experience", "Projects", "Research", "About", "Contact"].map(
            (n) => (
              <a key={n} href={"#" + n.toLowerCase()}>
                {n}
              </a>
            ),
          )}
          <button className="mode" onClick={toggle}>
            {compact ? "3D journey" : "Compact view"}
          </button>
        </nav>
        <a className="cv" href={pdf}>
          Résumé <Icon name="out" />
        </a>
      </div>
    </header>
  );
}
function Intro({ compact }: { compact: boolean }) {
  return (
    <>
      <div className="intro">
        <img
          className="art"
          fetchPriority="high"
          src="/sunrise.webp"
          alt=""
          width="1983"
          height="793"
        />
        <div className="frame vista">
          <div className="over">Machine learning engineer &amp; researcher</div>
          <h1>
            Steven Kiss<span>.</span>
          </h1>
          <p>
            I build recommendation and retrieval systems and research how to
            turn large document collections into knowledge graphs.
          </p>
          <div className="school">
            BS/MS Computer Science <span>·</span> Purdue University
          </div>
          <div className="actions">
            <a className="fill" href="#experience">
              Explore my work <Icon />
            </a>
            <a className="cv" href="#contact">
              Get in touch <Icon name="mail" />
            </a>
          </div>
          <Social />
          <a href={compact ? "/climb/" : "#trail"} className="summit">
            <Icon name="mountain" />
            <span>
              Climb Kilimanjaro<small>Follow my 7-day route in 3D</small>
            </span>
            <Icon />
          </a>
        </div>
      </div>
      <div className="proof">
        <div className="frame stats">
          <a href="/work/ibotta/#results">
            <Icon name="bars" />
            <span>
              <b>38.6% Recall@10</b>Ibotta · 4.3% baseline, offline
            </span>
            <Icon name="out" />
          </a>
          <a href="/work/chipt/#results">
            <Icon name="docs" />
            <span>
              <b>96% Recall@10</b>ChiPT · 600+ generated queries
            </span>
            <Icon name="out" />
          </a>
          <a href="#research">
            <Icon name="trophy" />
            <span>
              <b>2 first-place awards</b>Purdue · AI Forge &amp; BME
            </span>
            <Icon />
          </a>
        </div>
      </div>
    </>
  );
}
const routes = ZONES.flatMap((z) => z.routes);
const work = [
  [
    "Ibotta",
    "I fine-tuned Llama to predict the next offer a shopper would choose. Constrained decoding kept every prediction within a catalog of 100,000+ offer groups.",
  ],
  [
    "MI.N.DS Lab, Purdue",
    "At Purdue, I work on Corpus2Graph. We’re building searchable knowledge graphs from large collections of documents, starting with SEC Form 10-K annual reports. The goal is to trace relationships between companies and people back to the passages that support them.",
  ],
  [
    "AI Forge — ChiPT",
    "I co-built a course assistant used by 100+ students. I redesigned its vector database and raised document ingestion success from 90% to 98%.",
  ],
  [
    "TMIC Lab",
    "I combined CT features and health records to predict outcomes after pancreatic surgery. Our best model reached 0.72 cross-validated AUROC across 311 patients.",
  ],
  [
    "Kimberly-Clark",
    "I automated 100+ hours of annual emissions reporting, then led a 12-person Purdue team studying which plants and products contributed most to emissions.",
  ],
  [
    "National Space Intelligence Center",
    "I led a team comparing five clustering methods on US atmospheric data. Our clusters overlapped US biomes by more than 60%.",
  ],
  [
    "The MITRE Corporation",
    "I designed and simulated a 50 MHz ring oscillator and mentored a colleague in chip design and verification.",
  ],
];
function Work({
  entry: [name, summary],
  id,
}: {
  entry: string[];
  id?: string;
}) {
  const r = routes.find((x) => x.org === name)!;
  const roles =
    name === "Kimberly-Clark"
      ? [r, routes.find((x) => x.org.includes("×"))!]
      : [r];
  return (
    <article id={id} className="job">
      {id && (
        <span className="camp-name">
          {
            {
              ibotta: "01 · Shira 1 Camp",
              minds: "02 · Shira 2 Camp",
              chipt: "03 · Barranco Camp",
              tmic: "04 · Barafu Camp",
            }[id]
          }
        </span>
      )}
      <div>
        <h3>{r.org}</h3>
        {roles.map((x) => (
          <div className="position" key={x.role}>
            {x.role}
            <small>
              {x.when} · {x.where}
            </small>
          </div>
        ))}
      </div>
      <div>
        <p>{summary}</p>
        <div className="tags">
          {r.rack.slice(0, 4).map((t) => (
            <span key={t}>{t}</span>
          ))}
        </div>
        <div className="links">
          {r.caseStudy && (
            <a href={r.caseStudy}>
              Case study <Icon />
            </a>
          )}
          {r.caseStudy && (
            <a href={r.caseStudy + "#approach"}>
              Try example <Icon />
            </a>
          )}
          {r.links?.map((x) => (
            <a key={x.href} href={x.href}>
              {x.label} <Icon name="out" />
            </a>
          ))}
        </div>
        <details>
          <summary>
            {name.startsWith("MI.")
              ? "Explore a 10-K example"
              : "Technical details"}
          </summary>
          {name.startsWith("MI.") && <Explorer id="minds" />}
          {roles.map((x) => (
            <ul key={x.org}>
              {x.pitches.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          ))}
        </details>
      </div>
    </article>
  );
}
function Project({ project: c, image }: { project: Crag; image?: string }) {
  return (
    <article className="project">
      {image && (
        <a
          href={c.href ?? "/previews/rebalancer.webp"}
          aria-label={
            c.href ? "Try " + c.name : "Enlarge offline Rebalancer dashboard"
          }
        >
          <img
            loading="lazy"
            src={"/previews/" + image + ".webp"}
            alt={c.name + (c.href ? " guest interface" : " offline dashboard")}
            width="930"
            height="600"
          />
        </a>
      )}
      <div>
        <h3>{c.name}</h3>
        <p>{c.desc}</p>
        <div className="tags">
          {c.rack.slice(0, 3).map((t) => (
            <span key={t}>{t}</span>
          ))}
        </div>
        {c.href ? (
          <a href={c.href}>
            {c.hrefLabel ?? "View code"} <Icon name="out" />
          </a>
        ) : (
          <small>{c.private}</small>
        )}
        <details>
          <summary>
            {image === "rep"
              ? "Try a workout"
              : image === "doodle"
                ? "Try the drawing grid"
                : "How it works"}
          </summary>
          {image === "rep" && <Practice />}
          {image === "doodle" && <Sketch />}
          <ul>
            {c.points.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </details>
      </div>
    </article>
  );
}

function Gallery() {
  const [i, set] = useState(0);
  const [j, show] = useState(0);
  const h = HOBBIES[i],
    shot = h.photos[j];
  return (
    <div className="gallery">
      <div className="photo">
        <img
          {...pic(shot.src, "(max-width:800px) 94vw, 48vw")}
          loading="lazy"
          style={{ objectPosition: shot.focus }}
          alt={h.title + " · Steven’s photo " + (j + 1)}
        />
        {h.photos.length > 1 && (
          <div>
            <button
              aria-label="Previous photo"
              onClick={() => show((j + h.photos.length - 1) % h.photos.length)}
            >
              ←
            </button>
            <span aria-live="polite">
              {j + 1} / {h.photos.length}
            </span>
            <button
              aria-label="Next photo"
              onClick={() => show((j + 1) % h.photos.length)}
            >
              →
            </button>
          </div>
        )}
      </div>
      <div>
        <div className="choices">
          {HOBBIES.map((x, k) => (
            <button
              key={x.id}
              aria-pressed={i === k}
              onClick={() => {
                set(k);
                show(0);
              }}
            >
              {x.title}
            </button>
          ))}
        </div>
        <p>{h.text}</p>
        <a href="/climb/">
          Retrace my Kilimanjaro climb <Icon />
        </a>
      </div>
    </div>
  );
}
export default function Home() {
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    let pref = null;
    try {
      pref = localStorage.getItem("portfolio-layout");
    } catch {}
    setCompact(
      pref
        ? pref === "compact"
        : matchMedia("(prefers-reduced-motion: reduce)").matches,
    );
  }, []);
  function toggle() {
    const candidates = Array.from(
      document.querySelectorAll<HTMLElement>(
        ".job,.project,.paper,#about,#education,footer",
      ),
    );
    const anchor = candidates.find((el) => {
      const box = el.getBoundingClientRect();
      return box.height > 0 && box.bottom > 100 && box.top < innerHeight * 0.8;
    });
    const y = anchor?.getBoundingClientRect().top;
    setCompact(!compact);
    try {
      localStorage.setItem("portfolio-layout", compact ? "journey" : "compact");
    } catch {}
    if (anchor && y !== undefined && scrollY > 80)
      requestAnimationFrame(() =>
        window.scrollBy({
          top: anchor.getBoundingClientRect().top - y,
          behavior: "instant",
        }),
      );
  }

  useEffect(() => {
    const jump = () => {
      const hash = location.hash.slice(1);
      if (
        [
          "shira1",
          "shira2",
          "barranco",
          "barafu",
          "summit",
          "crags",
          "register",
          "coursework",
          "basecamp",
        ].includes(hash) ||
        new URLSearchParams(location.search).has("shot")
      )
        location.replace("/climb/" + location.search + location.hash);
      else if (hash === "resume") location.replace(pdf);
    };
    jump();
    window.addEventListener("hashchange", jump);
    return () => window.removeEventListener("hashchange", jump);
  }, []);
  return (
    <div id="top" className={compact ? "compact" : "expedition"}>
      <a href="#main" className="skip">
        Skip to content
      </a>
      <Header compact={compact} toggle={toggle} />
      <main id="main">
        <Intro compact={compact} />
        <Ascent enabled={!compact} />
        <div id="trail">
          <div className="frame">
            <span>LEMOSHO ROUTE · TANZANIA</span>
            <h2>My climb up Kilimanjaro</h2>
            <p>
              On January 3, 2026, I reached Uhuru Peak at 6:51 am. Follow the
              trail through my work, or jump straight to a section.
            </p>
            <a href="#experience">Experience ↓</a>{" "}
            <a href="#projects">Projects ↓</a> <a href="#research">Papers ↓</a>
          </div>
        </div>
        <section className="frame" id="experience">
          <div className="sectionHeading">
            <h2>Selected experience</h2>
            <a href={pdf}>
              Full résumé <Icon name="out" />
            </a>
          </div>
          <div className="route-jobs">
            {work.slice(0, 4).map((entry, i) => (
              <Work
                key={entry[0]}
                entry={entry}
                id={["ibotta", "minds", "chipt", "tmic"][i]}
              />
            ))}
          </div>
          <details id="earlier" className="more">
            <summary>
              Earlier experience · Kimberly-Clark, NSIC &amp; MITRE
            </summary>
            {work.slice(4).map((entry) => (
              <Work key={entry[0]} entry={entry} />
            ))}
          </details>
        </section>
        <section id="projects" className="frame">
          <span className="marker">05 · Uhuru Peak</span>
          <h2>Projects</h2>
          <div className="projects">
            {[0, 2, 1, 3].map((n, i) => (
              <Project
                key={n}
                project={CRAGS[n]}
                image={["rep", "doodle", "rebalancer", "hanzi"][i]}
              />
            ))}
          </div>
          <details className="more">
            <summary>More software projects</summary>
            <div className="projects">
              {CRAGS.slice(4).map((c) => (
                <Project key={c.name} project={c} />
              ))}
            </div>
          </details>
        </section>
        <section className="frame" id="research">
          <span className="marker">06 · Millennium Camp</span>
          <h2>Papers &amp; posters</h2>
          {PAPERS.map((p, i) => (
            <a className="paper" href={p.href} key={p.title}>
              <img
                src={p.href
                  ?.replace("/papers/", "/previews/")
                  .replace(".pdf", ".png")}
                loading="lazy"
                alt=""
              />
              <div>
                <small>
                  {p.kind}
                  {i === 1
                    ? " · 1ST PLACE · AI FORGE"
                    : i === 0
                      ? " · BME SYMPOSIUM"
                      : ""}
                </small>
                <h3>{p.title}</h3>
                <p>{p.desc}</p>
              </div>
              <span>
                PDF <Icon name="out" />
              </span>
            </a>
          ))}
          <div id="education" className="education">
            <h3>Purdue University</h3>
            <p>BS/MS Computer Science · {GPA} GPA</p>
            <details>
              <summary>Coursework &amp; grades</summary>
              {COURSE_GROUPS.map((g) => (
                <div key={g.name}>
                  <h4>{g.name}</h4>
                  {g.courses.map((c) => (
                    <div className="grade" key={c.code + c.title}>
                      <span>
                        {c.code} · {c.title}
                      </span>
                      <strong>{c.grade}</strong>
                    </div>
                  ))}
                </div>
              ))}
            </details>
          </div>
        </section>
        <section className="frame" id="about">
          <span className="marker">07 · Rainforest</span>
          <h2>Beyond the lab</h2>
          <Gallery />
        </section>
      </main>
      <footer id="contact">
        <div className="frame">
          <img
            loading="lazy"
            src="/images/avatar.webp"
            width="80"
            height="80"
            alt="Steven Kiss"
          />
          <h2>Get in touch</h2>
          <a href={"mailto:" + CONTACT.email}>
            {CONTACT.email} <Icon name="out" />
          </a>
          <Social />
          <a className="cv" href={pdf}>
            Résumé PDF <Icon name="out" />
          </a>{" "}
          <a href="#top">Back to top ↑</a>
          <p className="credit">
            Terrain adapted from{" "}
            <a href="https://skfb.ly/6UsZJ">Mount Kilimanjaro by Nate Loper</a>{" "}
            ·{" "}
            <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>
          </p>
        </div>
      </footer>
    </div>
  );
}
