import { useEffect, useRef } from "react";
import "./choice.css";

export function RouteChoice() {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const box = dialog.current!;
    // Respect bookmarks, browser history and explicit navigation to the compact view.
    if (
      location.hash ||
      new URLSearchParams(location.search).get("view") === "compact" ||
      scrollY > 12
    )
      return;
    const stop = () => {
      window.removeEventListener("scroll", scroll);
      document.removeEventListener("click", link, true);
      window.removeEventListener("hashchange", stop);
    };
    function link(e: MouseEvent) {
      if ((e.target as Element).closest('a[href^="#"]')) stop();
    }
    function scroll() {
      if (scrollY < 16) return;
      stop();
      if (location.hash || scrollY > innerHeight) return;
      box.showModal();
    }
    window.addEventListener("scroll", scroll, { passive: true });
    document.addEventListener("click", link, true);
    window.addEventListener("hashchange", stop);
    return stop;
  }, []);
  return (
    <dialog className="choice" ref={dialog} aria-labelledby="choice-title">
      <form method="dialog">
        <button
          className="dismiss"
          aria-label="Close and continue in compact view"
        >
          ×
        </button>
        <span className="choice-label">STEVEN KISS · PORTFOLIO</span>
        <h2 id="choice-title">Choose your route</h2>
        <div className="paths">
          <a href="/climb/">
            <img src="/work/chipt-hero.webp" alt="" />
            <strong>
              Immersive journey <span>→</span>
            </strong>
            <span>
              Follow the Jeep and hiker up Kilimanjaro. Explore my work at each
              camp.
            </span>
          </a>
          <button autoFocus>
            <img src="/sunrise.webp" alt="" />
            <strong>
              Compact view <span>↓</span>
            </strong>
            <span>
              Scan my experience, browse projects and open papers or my résumé.
            </span>
          </button>
        </div>
      </form>
    </dialog>
  );
}
