import { useState } from "react";
import "./samples.css";

export function Sketch() {
  const [pixels, set] = useState<Set<number>>(new Set());
  const [last, remember] = useState<number[] | null>(null);
  function stroke(e: React.PointerEvent<SVGSVGElement>, start = false) {
    if (!start && !e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const box = e.currentTarget.getBoundingClientRect();
    const x = Math.floor((28 * (e.clientX - box.left)) / box.width),
      y = Math.floor((28 * (e.clientY - box.top)) / box.height);
    const [a, b] = !start && last ? last : [x, y];
    const steps = Math.max(1, Math.abs(x - a), Math.abs(y - b));
    set((old) => {
      const next = new Set(old);
      for (let i = 0; i <= steps; i++) {
        const u = Math.round(a + ((x - a) * i) / steps),
          v = Math.round(b + ((y - b) * i) / steps);
        if (u >= 0 && u < 28 && v >= 0 && v < 28) next.add(v * 28 + u);
      }
      return next;
    });
    remember([x, y]);
  }
  return (
    <div className="sample">
      <p>
        Draw a shape to see the 28 × 28 grid a model receives. This example
        stays in your browser.
      </p>
      <svg
        viewBox="0 0 28 28"
        aria-label="Drawing grid"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          stroke(e, true);
        }}
        onPointerMove={(e) => stroke(e)}
      >
        {[...pixels].map((i) => (
          <rect
            key={i}
            x={i % 28}
            y={Math.floor(i / 28)}
            width="1"
            height="1"
            fill="#101f31"
          />
        ))}
      </svg>
      <div>
        <button
          onClick={() =>
            set(
              new Set([
                146,
                161,
                402,
                406,
                410,
                414,
                ...Array.from({ length: 16 }, (_, i) => 18 * 28 + 6 + i),
                481,
                498,
                454,
                469,
              ]),
            )
          }
        >
          Sample
        </button>
        <button onClick={() => set(new Set())}>Clear</button>
      </div>
      <output>{pixels.size} of 784 pixels filled</output>
    </div>
  );
}
export function Practice() {
  const options = ["Retrieval", "ML system design", "Model evaluation"];
  const [scores, set] = useState([2, 3, 4]);
  const next = scores.indexOf(Math.min(...scores));
  return (
    <div className="sample">
      <p>
        Try a simplified workout. The weakest skill goes first. Mark an exercise
        complete to see what comes next.
      </p>
      {options.map((o, i) => (
        <div key={o}>
          {o} <meter min="0" max="5" value={scores[i]} aria-label={o} />
        </div>
      ))}
      <output>
        {scores[next] === 5
          ? "Workout complete"
          : "Next · " +
            [
              "Explain Recall@10",
              "Design a recommender",
              "Choose a validation split",
            ][next]}
      </output>
      {scores[next] < 5 && (
        <button
          onClick={() => set(scores.map((s, i) => s + Number(i === next)))}
        >
          Complete exercise
        </button>
      )}
      <button onClick={() => set([2, 3, 4])}>Reset</button>
    </div>
  );
}
