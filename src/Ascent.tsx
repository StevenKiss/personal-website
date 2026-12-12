import { useEffect, useRef } from "react";
import type { MountainScene } from "./scene/MountainScene";
import "./ascent.css";

// Interpolate between actual content positions, including expanded details.
const stages = [
  ["trail", 0, "Road to Shira"],
  ["experience", 1, "Shira 1 Camp"],
  ["minds", 2, "Shira 2 Camp"],
  ["chipt", 3, "Barranco Camp"],
  ["tmic", 4, "Barafu Camp"],
  ["projects", 5, "Uhuru Peak"],
  ["research", 6, "Millennium Camp"],
  ["education", 7, "Mweka Trail"],
  ["about", 8, "Rainforest"],
  ["contact", 9, "Mweka Gate"],
] as const;

export function Ascent({ enabled }: { enabled: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  const altitude = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!enabled) return;
    const layer = host.current!;
    const nodes = stages.map(([id]) => document.getElementById(id)!);
    const canvas = document.createElement("canvas");
    let scene: MountainScene | undefined,
      disposed = false,
      started = false,
      frame = 0,
      target = 0,
      visible = false;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let points: number[] = [];
    function layout() {
      points = nodes.map(
        (node, i) =>
          node.getBoundingClientRect().top +
          scrollY -
          (i === 0 ? innerHeight * 0.48 : 76),
      );
      update();
    }
    function update() {
      frame = 0;
      visible =
        scrollY > points[0] - innerHeight * 0.51 &&
        scrollY < points.at(-1)! + innerHeight;
      if (scene) scene.paused = !visible;
      if (!visible) {
        layer.hidden = true;
        return;
      }
      layer.hidden = false;
      let i = 0;
      while (i + 1 < points.length && points[i + 1] <= scrollY) i++;
      const progress =
        i === points.length - 1
          ? 0
          : Math.max(
              0,
              (scrollY - points[i]) / Math.max(1, points[i + 1] - points[i]),
            );
      target = i + progress;
      if (label.current)
        label.current.textContent =
          target < 0.55 ? "Road to Shira" : stages[Math.round(target)][2];
      if (scene) scene.setStop(target);
      else if (!started && scrollY > 8) void start();
    }
    async function start() {
      started = true;
      try {
        if (!canvas.getContext("webgl2", { antialias: false, alpha: false }))
          return;
        layer.prepend(canvas);
        const { MountainScene } = await import("./scene/MountainScene");
        if (disposed) return;
        const next = await MountainScene.create(canvas, {
          quality: "low",
          mobile: true,
          reducedMotion: reduced.matches,
        });
        if (disposed) {
          next.dispose();
          return;
        }
        scene = next;
        next.onAltitude = (ft) => {
          if (altitude.current)
            altitude.current.textContent = ft.toLocaleString("en-US") + " FT";
        };
        next.onFirstFrame = () => layer.classList.add("painted");
        next.jump(target);
        next.paused = !visible;
      } catch {
        canvas.remove();
      }
    }
    const scroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const observer = new ResizeObserver(layout);
    nodes.forEach((el) => observer.observe(el));
    observer.observe(document.body);
    window.addEventListener("scroll", scroll, { passive: true });
    window.addEventListener("resize", layout);
    layout();
    return () => {
      disposed = true;
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", scroll);
      window.removeEventListener("resize", layout);
      scene?.dispose();
      canvas.remove();
      layer.classList.remove("painted");
    };
  }, [enabled]);
  return (
    <div className="backcountry" ref={host} aria-hidden="true">
      <div className="elevation">
        <span ref={label} />
        <b ref={altitude} />
      </div>
    </div>
  );
}
