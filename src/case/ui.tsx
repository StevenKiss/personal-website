import { pic } from "../img";
import type { ReactNode } from "react";

/* Small building blocks shared by the case-study pages. */

export function Stats({ items }: { items: { n: string; l: string }[] }) {
  return (
    <div className="cs-stats">
      {items.map((s) => (
        <div key={s.l} className="cs-stat"><span className="cs-stat-n">{s.n}</span><span className="cs-stat-l">{s.l}</span></div>
      ))}
    </div>
  );
}

export function Section({ id, kicker, title, children }: { id: string; kicker: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="cs-section" aria-labelledby={`${id}-h`}>
      <span className="cs-kicker">{kicker}</span>
      <h2 id={`${id}-h`}>{title}</h2>
      {children}
    </section>
  );
}

/** A left-to-right pipeline diagram that stacks vertically on phones. */
export function Flow({ steps, caption }: { steps: { t: string; d: string; hl?: boolean }[]; caption?: string }) {
  return (
    <figure className="cs-flow">
      <ol>
        {steps.map((s, i) => (
          <li key={s.t} className={s.hl ? "hl" : undefined}>
            <span className="cs-flow-i">{String(i + 1).padStart(2, "0")}</span>
            <strong>{s.t}</strong>
            <span>{s.d}</span>
          </li>
        ))}
      </ol>
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}

/**
 * Horizontal bar chart: one series, bars on a shared zero baseline, values labelled directly,
 * a per-bar hover tooltip, and the data repeated in a visually hidden table for screen readers.
 */
export function Bars({ title, unit, max, rows, note }: {
  title: string; unit: string; max: number; note?: string;
  rows: { label: string; value: number; err?: number; hl?: boolean; display?: string }[];
}) {
  const W = 560, rowH = 46, left = 190, right = 70, top = 8;
  const H = top + rows.length * rowH;
  const x = (v: number) => left + (v / max) * (W - left - right);
  return (
    <figure className="cs-chart">
      <figcaption className="cs-chart-title">{title}</figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={title}>
        <line x1={left} x2={left} y1={top - 4} y2={H} className="cs-axis" />
        {rows.map((r, i) => {
          const y = top + i * rowH + 10, bw = Math.max(2, x(r.value) - left);
          const text = r.display ?? `${r.value}${unit}`;
          return (
            <g key={r.label} className={`cs-bar${r.hl ? " hl" : ""}`}>
              <title>{`${r.label}: ${text}${r.err ? ` (± ${r.err})` : ""}`}</title>
              <rect x={0} y={y - 10} width={W} height={rowH} className="cs-hit" />
              <text x={left - 12} y={y + 13} textAnchor="end" className="cs-bar-label">{r.label}</text>
              <path d={`M${left} ${y} h${bw - 4} a4 4 0 0 1 4 4 v18 a4 4 0 0 1 -4 4 h${-(bw - 4)} z`} className="cs-bar-fill" />
              {r.err !== undefined && (
                <path d={`M${x(r.value - r.err)} ${y + 13} H${x(r.value + r.err)} M${x(r.value - r.err)} ${y + 7} v12 M${x(r.value + r.err)} ${y + 7} v12`} className="cs-err" />
              )}
              <text x={x(r.value + (r.err ?? 0)) + 10} y={y + 18} className="cs-bar-value">{text}</text>
            </g>
          );
        })}
      </svg>
      {note && <p className="cs-chart-note">{note}</p>}
      <div className="sr-only"><table>
        <caption>{title}</caption>
        <tbody>{rows.map((r) => <tr key={r.label}><th scope="row">{r.label}</th><td>{r.display ?? `${r.value}${unit}`}{r.err ? ` ± ${r.err}` : ""}</td></tr>)}</tbody>
      </table></div>
    </figure>
  );
}

export function Decisions({ items }: { items: { t: string; d: ReactNode }[] }) {
  return (
    <div className="cs-decisions">
      {items.map((it, i) => (
        <article key={it.t} className="cs-decision">
          <span className="cs-flow-i">{String(i + 1).padStart(2, "0")}</span>
          <h3>{it.t}</h3>
          <p>{it.d}</p>
        </article>
      ))}
    </div>
  );
}

export function Artifact({ src, alt, caption, href }: { src: string; alt: string; caption: string; href?: string }) {
  return (
    <figure className="cs-artifact">
      <a href={href ?? src} target="_blank" rel="noreferrer"><img src={src} alt={alt} loading="lazy" /></a>
      <figcaption>{caption}{href && <> · <a href={href} target="_blank" rel="noreferrer">Open full size</a></>}</figcaption>
    </figure>
  );
}

/** An embedded Vimeo video, 16:9, lazy-loaded so it costs nothing until scrolled near. */
export function Video({ id, title, caption, start }: { id: string; title: string; caption: string; start?: string }) {
  const t = start ? `#t=${start}` : "";
  return (
    <figure className="cs-artifact cs-video" id="presentation">
      <div className="cs-video-frame">
        <iframe src={`https://player.vimeo.com/video/${id}?dnt=1&title=0&byline=0&portrait=0${t}`} title={title} loading="lazy"
          allow="fullscreen; picture-in-picture; encrypted-media" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen />
      </div>
      <figcaption>{caption} · <a href={`https://vimeo.com/${id}${t}`} target="_blank" rel="noreferrer">Watch on Vimeo</a></figcaption>
    </figure>
  );
}

export const Code = ({ children }: { children: ReactNode }) => <pre className="cs-code" tabIndex={0} aria-label="Code example"><code>{children}</code></pre>;

/** A row of real photos from the work: presentations, teams, awards. */
export function Photos({ items }: { items: { src: string; alt: string; caption: string; focus?: string; wide?: boolean }[] }) {
  return (
    <div className="cs-photos">
      {items.map((p) => (
        <figure key={p.src} className={p.wide ? "wide" : undefined}>
          <a href={p.src} target="_blank" rel="noreferrer"><img {...pic(p.src, p.wide ? "(min-width: 980px) 640px, 100vw" : "(min-width: 980px) 320px, 50vw")} alt={p.alt} loading="lazy" style={{ objectPosition: p.focus ?? "50% 40%" }} /></a>
          <figcaption>{p.caption}</figcaption>
        </figure>
      ))}
    </div>
  );
}
