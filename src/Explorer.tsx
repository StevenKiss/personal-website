import { useState } from "react";
import "./explorer.css";

const examples = {
  ibotta: {
    title: "Follow one recommendation",
    intro:
      "Illustrative offers and IDs. Select a stage to trace the prediction.",
    steps: [
      [
        "History",
        "Oats → milk → coffee",
        "A shopper’s previous offers give the model a sequence of choices.",
      ],
      [
        "Encode",
        "Coffee → [12, 6, 4]",
        "Residual clustering assigns each offer group a short sequence of codes, from coarse to fine.",
      ],
      [
        "Generate",
        "[12] → [12, 6] → [12, 6, 9]",
        "A prefix tree rules out continuations that cannot lead to an eligible offer.",
      ],
      [
        "Decode",
        "[12, 6, 9] → Espresso beans",
        "The completed ID points back to a real offer group. This is one candidate in the ranked list.",
      ],
    ],
  },
  chipt: {
    title: "Follow a student question",
    intro: "An illustrative exchange using a fictional syllabus.",
    steps: [
      [
        "Ask",
        "Can I submit Lab 2 late?",
        "The course determines which collection the assistant searches.",
      ],
      [
        "Retrieve",
        "Syllabus · page 4",
        "“Labs have a 24-hour grace period. Exams do not.” The retriever returns this passage with a link to the page.",
      ],
      [
        "Draft",
        "Yes, within 24 hours. [p. 4]",
        "The draft links to the original page so an instructor can check the answer.",
      ],
      [
        "Review",
        "Instructor → Student",
        "An instructor reviews or edits the answer before the student sees it.",
      ],
    ],
  },
  tmic: {
    title: "Compare feature combinations",
    intro:
      "Five-fold cross-validation on 311 patients. The small differences do not establish superiority.",
    steps: [
      [
        "Core model",
        "0.720 AUROC",
        "Health records plus features from the pancreas and kidneys.",
      ],
      [
        "Add veins",
        "0.718 AUROC",
        "Adding the splenic and portal veins changes mean AUROC by −0.002 relative to the core model.",
      ],
      [
        "Add liver",
        "0.713 AUROC",
        "Including liver features gives a mean AUROC 0.007 below the core model.",
      ],
    ],
  },
  minds: {
    title: "Which Alex Kim?",
    intro:
      "A fictional example of entity ambiguity. Select a clue to change the graph path.",
    steps: [
      [
        "Name only",
        "Alex Kim → A or B?",
        "Two people share a name. A name match alone cannot identify the author.",
      ],
      [
        "Affiliation",
        "North Lab → Alex A → Vision",
        "A record linking the author to North Lab points to the computer vision researcher.",
      ],
      [
        "Coauthor",
        "Sam Lee → Alex B → Robotics",
        "A paper coauthored by Sam Lee points to the robotics researcher in this example.",
      ],
    ],
  },
};
export function Explorer({ id }: { id: keyof typeof examples }) {
  const [index, set] = useState(0);
  const { title, intro, steps } = examples[id];
  const [, answer, detail] = steps[index];
  return (
    <div className="explorer">
      <h3>{title}</h3>
      <p>{intro}</p>
      <div role="group" aria-label={title}>
        {steps.map(([label], i) => (
          <button key={label} aria-pressed={index === i} onClick={() => set(i)}>
            {label}
          </button>
        ))}
      </div>
      <div aria-live="polite">
        <b>{answer}</b>
        {id === "minds" && (
          <svg viewBox="0 0 320 100" aria-hidden="true">
            {["North Lab", "Sam Lee"].map((n, i) => (
              <g
                key={n}
                opacity={index === 0 || index === i + 1 ? 1 : 0.38}
                transform={"translate(0 " + i * 50 + ")"}
              >
                <path stroke="#ffb563" d="M84 24H235" />
                {[n, i ? "Alex B" : "Alex A", i ? "Robotics" : "Vision"].map(
                  (label, j) => (
                    <g key={label} transform={"translate(" + j * 116 + " 0)"}>
                      <rect
                        x="1"
                        y="6"
                        rx="10"
                        width="86"
                        height="36"
                        fill="#264467"
                      />
                      <text
                        x="44"
                        y="29"
                        textAnchor="middle"
                        fontSize="13"
                        fill="white"
                      >
                        {label}
                      </text>
                    </g>
                  ),
                )}
              </g>
            ))}
          </svg>
        )}
        <p>{detail}</p>
      </div>
    </div>
  );
}
