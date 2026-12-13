import { useState } from "react";
import "./explorer.css";

const offers = [
  { name: "Espresso beans", code: [17, 203, 88, 5] },
  { name: "Decaf beans", code: [17, 203, 88, 9] },
  { name: "Cold brew", code: [17, 203, 91, 2] },
  { name: "Green tea", code: [17, 210, 32, 1] },
  { name: "Rolled oats", code: [42, 18, 77, 4] },
];
function Catalog() {
  const [prefix, set] = useState<number[]>([17, 203]);
  const [excluded, exclude] = useState(false);
  const available = offers.filter((_, i) => !excluded || i !== 0);
  const matches = (o: (typeof offers)[number]) =>
    prefix.every((n, i) => o.code[i] === n);
  const remaining = available.filter(matches);
  const choices = [...new Set(remaining.map((o) => o.code[prefix.length]))];
  return (
    <>
      <h3>Can the model recommend an expired offer?</h3>
      <p>
        Build a four-part offer ID. You’re choosing the next token in place of
        the model. Only tokens that lead to an eligible offer are available.
      </p>
      <label>
        <input
          type="checkbox"
          checked={excluded}
          onChange={(e) => {
            exclude(e.target.checked);
            set([17, 203]);
          }}
        />{" "}
        Expire the espresso offer
      </label>
      <div className="offer-list">
        {offers.map((o, i) => (
          <div key={o.name} data-muted={!remaining.includes(o)}>
            <span>
              {o.name}
              {excluded && i === 0 ? " · expired" : ""}
            </span>
            <code>
              {o.code.map((n, j) => (
                <span key={j} data-match={matches(o) && j < prefix.length}>
                  {n}
                </span>
              ))}
            </code>
          </div>
        ))}
      </div>
      <output>
        {prefix.length === 4
          ? "Selected offer · " + remaining[0].name
          : remaining.length +
            " eligible offers · choose token " +
            (prefix.length + 1)}
      </output>
      <div className="actions-lab">
        {prefix.length < 4 &&
          choices.map((n) => (
            <button key={n} onClick={() => set([...prefix, n])}>
              {n}
            </button>
          ))}
        <button
          disabled={!prefix.length}
          onClick={() => set(prefix.slice(0, -1))}
        >
          Back
        </button>
        <button onClick={() => set([])}>Start over</button>
      </div>
      <p>
        Try 88 with and without the expiration. Code 5 disappears when espresso
        expires, but 9 still reaches decaf. A prefix tree makes this check at
        every step of generation.
      </p>
      <small>
        Illustrative catalog and codes. This demonstrates eligibility filtering,
        not model scoring.
      </small>
    </>
  );
}

function Review() {
  const [exam, change] = useState(true);
  const [choice, select] = useState<number | null>(null);
  const [published, publish] = useState(false);
  const question = exam
    ? "Can I take the exam a day late?"
    : "Can I submit Lab 2 a day late?";
  const answers = [
    "Yes, the 24-hour grace period applies.",
    "No, exams are excluded from the grace period.",
  ];
  const correct = exam ? 1 : 0;
  return (
    <>
      <h3>Would you publish this answer?</h3>
      <p>
        Act as course staff. Check the draft against the retrieved passage
        before it reaches the student.
      </p>
      <div className="actions-lab">
        {["Exam", "Lab"].map((s, i) => (
          <button
            key={s}
            aria-pressed={exam === (i === 0)}
            onClick={() => {
              change(i === 0);
              select(null);
              publish(false);
            }}
          >
            {s} question
          </button>
        ))}
      </div>
      <blockquote>
        <small>Student</small>
        {question}
      </blockquote>
      <blockquote>
        <small>Retrieved source · Syllabus, page 4</small>“Lab submissions have
        a 24-hour grace period. Exams are excluded.”
      </blockquote>
      {published ? (
        <output>
          Published with citation · {answers[correct]} [Syllabus, p. 4]
        </output>
      ) : (
        <>
          <blockquote>
            <small>AI draft · private</small>
            {answers[0]}
          </blockquote>
          <div className="actions-lab">
            {["Approve draft", "Edit to exclude exams"].map((v, i) => (
              <button
                key={v}
                onClick={() => {
                  select(i);
                  publish(i === correct);
                }}
              >
                {v}
              </button>
            ))}
          </div>
          {choice !== null && (
            <output>
              {exam
                ? "Check the exception in the second sentence. The draft applies the lab rule to an exam."
                : "The student asked about a lab. The first sentence supports the original draft."}
            </output>
          )}
        </>
      )}
      <p>
        The same passage answers both questions. A retrieval benchmark would
        count both as hits even if the draft misread the exception.
      </p>
      <small>Fictional course policy. Decisions stay in this browser.</small>
    </>
  );
}

function Ranking() {
  const [score, set] = useState(55);
  const negatives = [25, 45, 65, 85],
    positives = [75, score];
  const wins = positives
    .flatMap((p) => negatives.map((n) => (p > n ? 1 : p === n ? 0.5 : 0)))
    .reduce<number>((a, b) => a + b, 0);
  return (
    <>
      <h3>What does AUROC measure?</h3>
      <p>
        Imagine six fictional cases. Two had the outcome we’re trying to predict
        and four did not. Compare each positive case with each negative case.
        Does the model rank the positive case higher?
      </p>
      <label>
        Score for case B · {score}
        <input
          type="range"
          min="0"
          max="100"
          value={score}
          onChange={(e) => set(Number(e.target.value))}
        />
      </label>
      <table>
        <caption>
          Eight comparisons · higher scores favor the target outcome
        </caption>
        <thead>
          <tr>
            <th scope="col">Case</th>
            {negatives.map((n) => (
              <th key={n} scope="col">
                {n}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {positives.map((p, i) => (
            <tr key={i}>
              <th scope="row">
                {i ? "B" : "A"} · {p}
              </th>
              {negatives.map((n) => (
                <td key={n} data-win={p > n}>
                  {p > n ? "Win" : p === n ? "Tie" : "Loss"}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <output>
        {wins} / 8 = {(wins / 8).toFixed(3)} AUROC
      </output>
      <p>
        Move B from 55 to 75. One comparison changes, raising AUROC by 0.125. A
        tie earns half a point. This measures ordering across pairs, so a score
        of 0.72 doesn’t mean 72% of predictions were correct.
      </p>
      <small>
        Teaching example only. The research results below use the actual study
        cohort.
      </small>
    </>
  );
}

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
const demos = { ibotta: Catalog, chipt: Review, tmic: Ranking, minds: Graph };
export function Explorer({ id }: { id: keyof typeof demos }) {
  const Demo = demos[id];
  return (
    <div className="explorer">
      <small>Interactive example</small>
      <Demo />
    </div>
  );
}
