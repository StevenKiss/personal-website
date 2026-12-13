import { useState } from "react";
import "./explorer.css";

function Graph() {
  const [shock, set] = useState(false);
  return (
    <>
      <h3>Who depends on a supplier two steps away?</h3>
      <p>
        Two fictional annual reports describe separate links. Combining them
        reveals an indirect dependency.
      </p>
      <blockquote>
        <small>Vale · Form 10-K</small>“We source battery cells from Cedar.”
      </blockquote>
      <blockquote>
        <small>North · Form 10-K</small>“Vale supplies the battery packs used in
        our vans.”
      </blockquote>
      <div className="network" data-shock={shock}>
        <span>Cedar</span> <div>cells</div> <span>Vale</span> <div>packs</div>{" "}
        <span>North</span>
      </div>
      <button aria-pressed={shock} onClick={() => set(!shock)}>
        {shock ? "Reset scenario" : "Pause Cedar shipments"}
      </button>
      <output>
        {shock
          ? "Vale is directly exposed. North could also face delays through Vale."
          : "Cedar supplies Vale. North buys from Vale, even though its filing never names Cedar."}
      </output>
      <p>
        To estimate the impact, we’d need more evidence about inventory,
        substitute suppliers and timing. The graph identifies a path to
        investigate.
      </p>
    </>
  );
}
export function Explorer() {
  return (
    <div className="explorer">
      <small>Interactive example</small>
      <Graph />
    </div>
  );
}
