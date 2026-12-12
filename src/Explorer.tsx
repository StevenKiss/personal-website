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
    title: "From a 10-K filing to a knowledge graph",
    intro:
      "Fictional example · “In May, Cedar acquired Vale. After the acquisition, Maya Chen became CEO of Vale.”",
    steps: [
      [
        "Extract facts",
        "Who acquired Vale?",
        "Cedar did. Each arrow records one fact. The first links two companies and the second links a person to a company.",
      ],
      [
        "Follow links",
        "Who leads the business Cedar acquired?",
        "Start at Cedar, follow the acquisition to Vale, then find the person who leads Vale. The graph connects the two sentences through the same company.",
      ],
      [
        "Check evidence",
        "Does Maya Chen lead Cedar?",
        "The passage names Vale, not Cedar. Even a model that finds all three names can link the wrong company. Reviewers check every relationship against its source.",
      ],
    ],
  },
};

function FeatureChart({ index }: { index: number }) {
  const errors = [0.041, 0.043, 0.061];
  return (
    <figure className="feature-chart">
      <figcaption>Mean AUROC ± standard deviation</figcaption>
      {examples.tmic.steps.map(([label, answer], i) => {
        const value = parseFloat(answer);
        return (
          <div key={label} data-active={i === index}>
            <span>{label}</span>
            <div aria-hidden="true">
              <i
                style={{
                  left: (value - errors[i]) * 100 + "%",
                  width: errors[i] * 200 + "%",
                }}
              />
            </div>
            <span>
              {value.toFixed(3)} ± {errors[i].toFixed(3)}
            </span>
          </div>
        );
      })}
      <small>
        Scale 0–1 · Longer lines indicate more variation across folds.
      </small>
    </figure>
  );
}

const paths = {
  ibotta: ["Past offers", "ID sequence", "Llama 3.2", "Next offer"],
  chipt: ["Student", "Course index", "Cited answer", "Instructor"],
};
export function Explorer({ id }: { id: keyof typeof examples }) {
  const [index, set] = useState(0);
  const [alternate, choose] = useState(false);
  const { title, intro } = examples[id];
  const steps =
    alternate && id === "ibotta"
      ? [
          [
            "History",
            "Apples → bananas → yogurt",
            "This sample shopper chose fruit and yogurt. The following codes are invented for illustration.",
          ],
          [
            "Encode",
            "Yogurt → [8, 3, 2]",
            "Similar offers share early codes. Changing purchase history changes the sequence fed to the model.",
          ],
          [
            "Generate",
            "[8] → [8, 3] → [8, 3, 7]",
            "Only eligible continuations survive. A code outside the catalog cannot be selected.",
          ],
          [
            "Decode",
            "[8, 3, 7] → Greek yogurt",
            "The final ID resolves to a candidate offer, not a guarantee of what the shopper will buy.",
          ],
        ]
      : alternate && id === "chipt"
        ? [
            [
              "Ask",
              "Can I take an exam a day late?",
              "Changing the question changes which policy the answer needs to address.",
            ],
            [
              "Retrieve",
              "Syllabus · page 4",
              "“Labs have a 24-hour grace period. Exams do not.” The same passage covers both policies.",
            ],
            [
              "Draft",
              "No, the grace period only covers labs. [p. 4]",
              "The answer needs to distinguish exams from lab assignments.",
            ],
            [
              "Review",
              "Instructor → Student",
              "Course staff can verify the exception and clarify any other arrangements before publishing.",
            ],
          ]
        : examples[id].steps;
  const [, answer, detail] = steps[index];
  return (
    <div className="explorer">
      <h3>{title}</h3>
      <p>{intro}</p>
      {(id === "ibotta" || id === "chipt") && (
        <label>
          Sample {id === "ibotta" ? "history" : "question"}{" "}
          <select
            value={Number(alternate)}
            onChange={(e) => choose(e.target.value === "1")}
          >
            <option value="0">
              {id === "ibotta" ? "Coffee shopper" : "Late lab"}
            </option>
            <option value="1">
              {id === "ibotta" ? "Yogurt shopper" : "Late exam"}
            </option>
          </select>
        </label>
      )}
      <div role="group" aria-label={title}>
        {steps.map(([label], i) => (
          <button key={label} aria-pressed={index === i} onClick={() => set(i)}>
            {label}
          </button>
        ))}
      </div>
      {id === "tmic" && <FeatureChart index={index} />}
      {(id === "chipt" || id === "ibotta") && (
        <ol className="journey" aria-label="Pipeline">
          {paths[id].map((stage, i) => (
            <li
              key={stage}
              aria-current={index === i ? "step" : undefined}
              data-lit={i <= index}
            >
              {stage}
            </li>
          ))}
        </ol>
      )}
      <div aria-live="polite">
        <b>{answer}</b>
        {id === "minds" && (
          <div className="filing-graph">
            <div>
              <span>Cedar</span>
              <strong>acquired →</strong>
              <span>Vale</span>
            </div>
            <div>
              <span>Maya Chen</span>
              <strong>leads →</strong>
              <span>Vale</span>
            </div>
            {index === 2 && (
              <blockquote>“Maya Chen became CEO of Vale.”</blockquote>
            )}
          </div>
        )}
        <p>{detail}</p>
      </div>
    </div>
  );
}
