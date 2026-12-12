import { useEffect, useRef, useState } from "react";
import type { MountainScene } from "./scene/MountainScene";
import "./ascent.css";
const stops = [
  "Road to Shira",
  "Shira Plateau",
  "Barranco Wall",
  "Barafu Camp",
  "Uhuru Peak",
];
const alt = [7380, 11844, 12795, 15331, 19341];
const positions = [0.8, 1.8, 3, 4, 5];
export function Ascent() {
  const host = useRef<HTMLDivElement>(null);
  const [active, set] = useState(0);
  const [live, enable] = useState(false);
  const [failed, fail] = useState(false);
  const [driving, setDriving] = useState(false);
  const [ready, show] = useState(false);

  const replay = useRef(() => {});
  const altitude = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () =>
      enable(
        !preference.matches &&
          !(navigator as Navigator & { connection?: { saveData: boolean } })
            .connection?.saveData,
      );
    update();
    preference.addEventListener("change", update);
    return () => preference.removeEventListener("change", update);
  }, []);
  useEffect(() => {
    const element = host.current!;
    const jobs = Array.from(
      document.querySelectorAll<HTMLElement>(".route-jobs .job"),
    );
    let driven = false;
    let scene: MountainScene | undefined,
      dead = false,
      loading = false,
      visible = false,
      raf = 0,
      started = 0,
      stop = 0;
    const canvas = document.createElement("canvas");
    const resize = new ResizeObserver(() => scene?.resize());
    const measure = () => {
      const y = innerHeight * (innerWidth <= 800 ? 0.54 : 0.39);
      const tops = jobs.map((el) => el.getBoundingClientRect().top);
      let i = 0;
      while (i < 3 && tops[i + 1] <= y) i++;
      const f = Math.min(1, Math.max(0, (y - tops[i]) / jobs[i].offsetHeight));
      stop = positions[i] + (positions[i + 1] - positions[i]) * f;
      set(Math.min(4, Math.round(i + f)));
      if (!started) scene?.setStop(stop);
    };
    const drive = (now: number) => {
      if (!visible || !started || !scene) return;
      const t = Math.min(1, (now - started) / 5000);
      setDriving(t < 0.7);
      scene.setStop(
        t < 0.7
          ? 0.38 + (0.17 * t) / 0.7
          : 0.55 + (Math.max(0.25, stop - 0.55) * (t - 0.7)) / 0.3,
      );
      if (t < 1) raf = requestAnimationFrame(drive);
      else {
        started = 0;
        setDriving(false);
        measure();
      }
    };
    function scroll() {
      measure();
      if (started && stop > 1.7) {
        started = 0;
        setDriving(false);
        cancelAnimationFrame(raf);
        scene?.setStop(stop);
      }
    }
    replay.current = () => {
      if (!scene || !visible) return;
      driven = true;
      cancelAnimationFrame(raf);
      scene.jump(0.38);
      started = performance.now();
      raf = requestAnimationFrame(drive);
    };
    async function start() {
      if (loading || !live || dead) return;
      loading = true;
      try {
        if (!canvas.getContext("webgl2", { alpha: false, antialias: false }))
          throw Error();
        element.prepend(canvas);
        const { MountainScene } = await import("./scene/MountainScene");
        if (dead) return;
        const next = await MountainScene.create(canvas, {
          quality: "low",
          mobile: true,
          reducedMotion: false,
        });
        if (dead) {
          next.dispose();
          return;
        }
        scene = next;
        resize.observe(element);
        next.onAltitude = (ft) => {
          if (altitude.current)
            altitude.current.textContent =
              Math.round(ft).toLocaleString("en-US") + " FT";
        };
        next.onFirstFrame = () => {
          show(true);
          if (stop < 1.4 && visible && !driven) replay.current();
        };
        next.jump(stop < 1.4 ? 0.38 : stop);
        next.paused = !visible;
      } catch {
        if (!dead) {
          fail(true);
          enable(false);
        }
      }
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting && entry.intersectionRatio >= 0.25;
        if (scene) scene.paused = !visible;
        if (visible) {
          measure();
          void start();
        } else {
          started = 0;
          setDriving(false);
          cancelAnimationFrame(raf);
        }
      },
      { threshold: [0, 0.25] },
    );
    const watch = new ResizeObserver(measure);
    jobs.forEach((el) => watch.observe(el));
    measure();
    io.observe(element);
    window.addEventListener("scroll", scroll, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      watch.disconnect();
      resize.disconnect();
      window.removeEventListener("scroll", scroll);
      window.removeEventListener("resize", measure);
      scene?.dispose();
      canvas.remove();
      setDriving(false);
      show(false);
    };
  }, [live]);
  return (
    <aside className="ascent" aria-label="Kilimanjaro journey">
      <div className="terrain" ref={host}>
        <div className="trail-heading">
          {ready ? (
            <button onClick={() => replay.current()}>↻ Jeep ride</button>
          ) : (
            <span>LEMOSHO ROUTE</span>
          )}
          {!failed && (
            <button onClick={() => enable(!live)}>
              {live ? "Still view" : "Enable 3D"}
            </button>
          )}
        </div>
        <div className="trail-info">
          <span ref={altitude} hidden={!ready} />
          {!ready && <span>{alt[active].toLocaleString("en-US")} FT</span>}
          <strong>{driving ? stops[0] : stops[active]}</strong>
          <div className="waypoints">
            {stops.map((s, i) => (
              <a
                key={s}
                href={"#" + ["ibotta", "minds", "chipt", "tmic", "earlier"][i]}
                title={
                  ["Ibotta", "MI.N.DS", "ChiPT", "TMIC", "Earlier experience"][
                    i
                  ]
                }
                aria-label={
                  ["Ibotta", "MI.N.DS", "ChiPT", "TMIC", "Earlier experience"][
                    i
                  ]
                }
                aria-current={active === i ? "step" : undefined}
              />
            ))}
          </div>
        </div>
      </div>
      <div className="trail-caption">
        <span>My climb · January 2026</span>
        <a href="/climb/">Full expedition ↗</a>
      </div>
    </aside>
  );
}
