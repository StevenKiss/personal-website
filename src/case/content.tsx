import { Explorer } from "../Explorer";
import type { ReactNode } from "react";
import { Artifact, Bars, Code, Decisions, Flow, Photos, Section, Stats, Video } from "./ui";

export interface CaseStudy {
  id: "ibotta" | "chipt" | "tmic";
  camp: string;          // where this chapter sits on the climb
  back: string;          // section on the main page to return to
  accent: string;
  hero: string;
  org: string;
  role: string;
  when: string;
  title: string;
  lede: string;
  stack: string[];
  body: ReactNode;
}

/* ===================================================================== Ibotta */
const ibotta: CaseStudy = {
  id: "ibotta", camp: "DAYS 4–5 · BARAFU CAMP · 15,331 FT", back: "barafu", accent: "#a9d2f0", hero: "/work/ibotta-hero.webp",
  org: "Ibotta", role: "Machine Learning Intern", when: "May – Aug 2026 · Denver, CO",
  title: "Teaching an LLM to recommend offers by writing their IDs",
  lede: "A two-stage generative recommender: every offer gets a short, meaningful “Semantic ID”, and a fine-tuned Llama model learns to generate the ID of the offer a shopper will want next, with decoding that can only produce real, eligible offers.",
  stack: ["Llama 3.2-1B", "QLoRA (4-bit)", "PEFT / TRL", "Unsloth", "BGE-M3", "Residual k-means", "PySpark", "Delta Lake", "MLflow", "Databricks", "pytest"],
  body: (
    <>
      <Stats items={[
        { n: "38.6%", l: "Recall@10 in offline evaluation, vs 4.3% for a popularity baseline" },
        { n: "100K+", l: "offer groups encoded as hierarchical Semantic IDs" },
        { n: "1B", l: "parameter Llama model fine-tuned with 4-bit QLoRA" },
        { n: "+0.05", l: "NDCG@4 for linked-account users on complex queries" },
      ]} />

      <Section id="challenge" kicker="THE CHALLENGE" title="Recommend the next offer from a huge, ever-changing catalog">
        <p>Recommenders usually either look up items whose embeddings sit near a user's, or re-rank a candidate pool using hand-built behavioural features. Both work, but neither lets a model <em>reason</em> over what an offer actually is.</p>
        <p>Recent research (the “TIGER” and Spotify “GLIDE” family of <strong>generative retrieval</strong>) suggests another route: describe every item with a short sequence of tokens and let a language model generate the next one. My summer project was to build that end to end for Ibotta's offer domain and test it fairly against what already exists.</p>
      </Section>

      <Section id="approach" kicker="HOW IT WORKS" title="Two stages: give every offer a name, then teach a model to say it">
        <Explorer id="ibotta" />
        <Flow caption="Stage 1 (steps 1–4) runs on Spark/Delta Lake; stage 2 (steps 5–6) fine-tunes and serves the model."
          steps={[
            { t: "Offer content", d: "Rebuilt one row per offer from the product, brand and tag tables" },
            { t: "Text recipe", d: "Versioned, unit-tested rules turn each offer into clean text" },
            { t: "Embeddings", d: "BGE-M3, 1,024-d, L2-normalised; duplicates encoded once" },
            { t: "Semantic ID", d: "Residual k-means: 4 levels × 256 codes, coarse → fine", hl: true },
            { t: "Fine-tuned Llama", d: "Reads a shopper's history of IDs, generates the next one", hl: true },
            { t: "Constrained decoding", d: "A prefix trie lets it output only real, eligible offers" },
          ]} />
        <p>A Semantic ID is the path an offer's embedding takes through four rounds of clustering. Each round clusters what the previous rounds didn't explain, so <strong>similar offers share prefixes</strong> and the model can generalise from one to the next. Added to the model's vocabulary, a shopper's history becomes a sentence it can continue:</p>
        <Code>{`<sid_l0_17><sid_l1_203><sid_l2_88><sid_l3_5>  <act_2>   ← an offer the shopper redeemed
<sid_l0_17><sid_l1_203><sid_l2_91><sid_l3_40> <act_1>   ← a related offer they unlocked
→ model generates:  <sid_l0_17><sid_l1_210><sid_l2_…><sid_l3_…>`}</Code>
      </Section>

      <Section id="decisions" kicker="KEY DECISIONS" title="What made it work">
        <Decisions items={[
          { t: "Ground the tokens before recommending", d: <>The model first learned what each new ID token <em>means</em> by translating IDs ↔ offer text across the catalog. Only the new embedding rows trained at first; a gradient hook zeroed updates to the original vocabulary so nothing it already knew was forgotten.</> },
          { t: "Make invalid recommendations impossible", d: <>A prefix trie over the eligible catalog masks every decoding step, so each output is a real offer. Beam search needed one more fix: the 4-bit fast path dropped the KV-cache reordering hook, which I re-bound.</> },
          { t: "Baseline first, then add signal", d: <>Trained a text-only model as a hard baseline, then a variant with a collaborative-filtering “soft prompt”: an ALS user vector projected into the model's embedding space.</> },
          { t: "Evaluate like a skeptic", d: <>Ceiling-normalised Recall@N as the headline, leakage-free time windows, and every model scored on the identical customers and split through one shared scorer.</> },
        ]} />
      </Section>

      <Section id="results" kicker="RESULTS" title="A strong first signal for generative recommendation">
        <Bars title="Recall@10 in offline evaluation" unit="%" max={45}
          rows={[{ label: "Generative recommender", value: 38.6, hl: true }, { label: "Popularity baseline", value: 4.3 }]}
          note="Offline evaluation on held-out activity. Higher is better." />
        <p>Separately, I analysed 50K held-out promotion rankings: users with linked accounts scored <strong>0.05 higher NDCG@4</strong> on complex queries than unlinked users, which supported the marketing team's case for investing more in account linking.</p>
      </Section>

      <Section id="craft" kicker="ENGINEERING" title="Built to be rerun, not just run once">
        <ul className="cs-list">
          <li>Every stage reads and writes a named, versioned Delta table, so each step can be rerun and reproduced on its own.</li>
          <li>The core logic (text recipe, quantiser, tokens, decoding, metrics) lives in Spark-free Python modules with pytest coverage off-cluster.</li>
          <li>Deterministic everything: seeded clustering and stable tie-breaks, so IDs don't shuffle between weekly refreshes.</li>
          <li>MLflow tags every run with its full identity (data, recipe version, model, K) for apples-to-apples comparison.</li>
        </ul>
        <p className="cs-fine">Shared at the level of my résumé: no customer data or proprietary details.</p>
      </Section>
    </>
  ),
};

/* ===================================================================== ChiPT */
const chipt: CaseStudy = {
  id: "chipt", camp: "DAY 3 · BARRANCO CAMP · 12,795 FT", back: "barranco", accent: "#e3ad72", hero: "/work/chipt-hero.webp",
  org: "AI Forge · Purdue University", role: "Undergraduate Researcher · Co-developer", when: "Sept 2025 – May 2026 · West Lafayette, IN",
  title: "ChiPT: AI answers that course staff approve first",
  lede: "A course Q&A platform where students ask questions and instructors review AI-drafted, source-linked answers grounded in the course's own materials before anything reaches a student.",
  stack: ["Python", "FastAPI", "Milvus", "Qwen3 embeddings", "SQLAlchemy", "SQLite", "JavaScript", "WebSockets", "pytest"],
  body: (
    <>
      <Stats items={[
        { n: "1st", l: "place, Purdue AI Forge Showcase ($1,000)" },
        { n: "96%", l: "document-level Recall@10 on 600+ generated test queries" },
        { n: "100+", l: "students using it in a live course" },
        { n: "90→98%", l: "document ingestion success after I batched vector inserts" },
      ]} />

      <Section id="challenge" kicker="THE CHALLENGE" title="Fast answers or trustworthy answers: pick one">
        <p>Students with a question either dig through slides and notes, which is accurate but slow, or ask a general-purpose chatbot, which is fast but can be confidently wrong and isn't tied to <em>their</em> course. Course staff, meanwhile, answer the same questions again and again.</p>
        <p>ChiPT's bet: let AI do the drafting and retrieval, and keep a human in the loop for anything that gets published.</p>
        <p>The same idea works outside class. In the spring we also built a version for Purdue's Birck Nanotechnology Center, where a senior research engineer fields a steady stream of questions about fabrication workflows and chip design. Grounded, expert-checked answers there save his time and help keep expensive lithography equipment from being misused.</p>
      </Section>

      <Section id="timeline" kicker="TWO SEMESTERS" title="First make it measurable, then make it a product">
        <Decisions items={[
          { t: "Fall 2025: the retrieval engine", d: <>A RAG backend over CS 373's lecture notes: chunking, Qwen3 embeddings in Milvus, document-level ranking, and an automated benchmark that turned “does retrieval work?” into a recall curve we could improve.</> },
          { t: "Spring 2026: a product people use", d: <>PDF ingestion, citations you can click to open, a database architecture that survives many users at once, multiple classes per deployment, instructor roster tools, and the poster and pitch that won the AI Forge Showcase.</> },
        ]} />
      </Section>

      <Section id="approach" kicker="HOW IT WORKS" title="From a student's question to a verified, cited answer">
        <Explorer id="chipt" />
        <Flow steps={[
          { t: "Student asks", d: "A question in their course's Q&A thread" },
          { t: "Answer cache", d: "Reuses a previously approved answer to a similar question" },
          { t: "Retrieve", d: "Qwen3 embeddings + Milvus search over the course materials", hl: true },
          { t: "Rank documents", d: "Chunks vote for whole documents; the top ones become context", hl: true },
          { t: "Draft with sources", d: "The model writes an answer with clickable citations" },
          { t: "Staff approve", d: "Instructors edit and publish; approved answers feed the cache" },
        ]} caption="Course materials enter through an ingestion pipeline: PDF → Markdown → semantic chunks → vectors, keeping each document's ID for citations." />
        <p>The loop at the end is the important part: every answer an instructor approves is embedded back into the answer cache, so <strong>the system gets better at its own course the more it's used</strong>.</p>
      </Section>

      <Section id="decisions" kicker="WHAT I BUILT" title="My part of a small team">
        <Decisions items={[
          { t: "One shared vector database", d: <>Each server worker was starting its own local Milvus instance, and with several running at once the system became unstable. I rebuilt the knowledge base around one shared Milvus instance with a separate collection per class: the concurrency crashes went away and each class's data stayed separate.</> },
          { t: "From prototype to multi-class platform", d: <>The first version assumed a single course. I redesigned the database schema around classes, enrollments and course invites, migrated the existing data, and scoped every API route to a class, so one deployment can serve many instructors and courses with separate knowledge bases.</> },
          { t: "PDFs in, cited answers out", d: <>Uploads now accept PDFs, converted to Markdown with marker-pdf so headings and lists survive chunking. Answers cite their sources as buttons that open the document beside the answer (PDF or Markdown), with a cleanup step that repairs malformed citation links from the model.</> },
          { t: "Ingestion that finishes", d: <>Large uploads were timing out. Inserting vectors in safe batches with retries raised the share of course documents that ingest successfully from about 90% to 98% in our testing. I also fixed knowledge bases breaking depending on which teammate had started the server, a file-permission inheritance bug.</> },
          { t: "Roster tools that can't half-fail", d: <>Role changes used to go out one request at a time, so a failure midway left the roster partly updated. Now pending changes are submitted together. Instructors can also paste a messy list of emails: the app extracts and de-duplicates them and enrolls students automatically when they sign up.</> },
          { t: "Measuring retrieval (fall)", d: <>Generated 600+ questions from the course documents and checked whether the right document appears in the top K, plus document-level ranking so the model gets whole, coherent sources instead of loose chunks.</> },
          { t: "The story on stage", d: <>I led the poster and slides for the Krenicki Center × AI Forge Showcase. For a general audience we reframed the use case from coursework to professional onboarding and led with the user's workflow instead of the internals. It placed first.</> },
        ]} />
      </Section>

      <Section id="results" kicker="RESULTS" title="Retrieval that finds the right source">
        <Bars title="Document-level retrieval recall" unit="%" max={100}
          rows={[{ label: "Recall@10", value: 96, hl: true }]}
          note="Share of 600+ generated test questions whose source document appeared in the top 10 retrieved. Measured with our automated benchmark." />
        <p>ChiPT ran in a 100+ student course and won <strong>first place at Purdue's AI Forge Showcase</strong>. The poster below, presented at the Krenicki Center × AI Forge showcase, shows the instructor view and the retrieval-recall curve against our earlier baseline.</p>
        <Artifact src="/work/chipt-poster.webp" alt="Research poster: Scalable Human-in-the-Loop RAG Knowledge Assistance, showing the ChiPT instructor interface, the response workflow, and a retrieval recall curve" caption="Poster: Scalable Human-in-the-Loop RAG Knowledge Assistance" href="/papers/rag-chipt-poster.pdf" />
        <Video id="1179604296" start="3m25s" title="ChiPT team presentation" caption="Our team's presentation. It starts at 3:25, where I walk through how we evaluated retrieval; scrub back for the full talk" />
        <Photos items={[
          { src: "/images/chipt-stage-presentation.webp", alt: "Steven and teammates presenting ChiPT on stage at the AI Forge Showcase", caption: "Presenting ChiPT at the AI Forge Showcase", wide: true },
          { src: "/images/chipt-team-first-place.webp", alt: "The ChiPT team with their first-place award", caption: "First place, AI Forge Showcase" },
          { src: "/images/chipt-award-certificate.webp", alt: "Steven holding the first-place certificate", caption: "The certificate" },
          { src: "/images/chipt-poster-presenting.webp", alt: "Steven walking visitors through the ChiPT poster", caption: "Walking judges through the poster" },
        ]} />
        <p className="cs-fine">Team: Steven Kiss and Ritwik Jayaraman (co-developers), with Ansh Tandon and Atharva Thakur; advised by Prof. Bruno Ribeiro. Supported by the Lilly Endowment through AI Forge.</p>
      </Section>
    </>
  ),
};

/* ===================================================================== TMIC */
const tmic: CaseStudy = {
  id: "tmic", camp: "DAY 3 · BARRANCO CAMP · 12,795 FT", back: "barranco", accent: "#cfb0e0", hero: "/work/tmic-hero.webp",
  org: "TMIC Lab · Purdue University", role: "Undergraduate Researcher · Lead author", when: "Sept 2025 – May 2026 · West Lafayette, IN",
  title: "Predicting recovery after pancreatic cancer surgery from pre-op CT scans",
  lede: "A multimodal model that combines health records with features measured organ by organ from CT scans, to estimate before surgery whether a patient will have a complication-free recovery.",
  stack: ["Python", "PyTorch", "TotalSegmentator", "PyRadiomics", "XGBoost", "scikit-learn", "3D CNNs"],
  body: (
    <>
      <Stats items={[
        { n: "1st", l: "place, 2026 Undergraduate BME Research Symposium" },
        { n: "311", l: "patients, single centre, 2015–2024" },
        { n: "63", l: "model combinations searched in a stacked ensemble" },
        { n: "0.72", l: "cross-validated AUROC for the best fusion" },
      ]} />

      <Section id="challenge" kicker="THE CHALLENGE" title="Pancreatic cancer surgery is high-stakes; who will recover well?">
        <p>Pancreatic ductal adenocarcinoma accounts for about 90% of pancreatic cancers and has a five-year survival rate under 10%. Surgery offers the best chance, but recovery varies widely.</p>
        <p>Surgeons summarise a good recovery as a <strong>textbook outcome</strong>: none of six complications (a clinically relevant pancreatic fistula, haemorrhage, bile leak, readmission within 30 days, death within 30 days, or a severe complication). In our cohort, 188 of 311 patients (60.45%) achieved it. Could information available <em>before</em> surgery predict who would?</p>
      </Section>

      <Section id="approach" kicker="HOW IT WORKS" title="Organ by organ, then fused">
        <Explorer id="tmic" />
        <Flow steps={[
          { t: "Segment", d: "TotalSegmentator isolates pancreas, liver, kidneys, spleen and portal/splenic vein" },
          { t: "Measure", d: "PyRadiomics extracts shape, intensity, texture, wavelet and LoG features per organ", hl: true },
          { t: "Select", d: "Drop near-constant features and one of every highly correlated pair (r > 0.95)" },
          { t: "Base models", d: "XGBoost per organ and for the health record, tuned with 5-fold CV", hl: true },
          { t: "Stack", d: "Out-of-fold predictions feed a logistic-regression meta-model; best of 63 combinations kept" },
          { t: "Test", d: "Retrain on all training data, evaluate once on a held-out 20%" },
        ]} />
        <p>Stacking on <strong>out-of-fold</strong> predictions was the key decision for a small cohort: the meta-model only ever sees predictions made on data the base model didn't train on, so fusion doesn't simply reward overfitting.</p>
      </Section>

      <Section id="results" kicker="RESULTS" title="Modest but real signal, reported honestly">
        <Bars title="Top fusion combinations: cross-validated AUROC (mean ± std)" unit="" max={0.8}
          rows={[
            { label: "Health record + pancreas + kidneys", value: 0.72, err: 0.041, hl: true, display: "0.720" },
            { label: "… + splenic & portal vein", value: 0.718, err: 0.043, display: "0.718" },
            { label: "… + liver", value: 0.713, err: 0.061, display: "0.713" },
          ]}
          note="Internal 5-fold cross-validation. 0.5 is chance; 1.0 is perfect." />
        <div className="cs-table-wrap" role="region" tabIndex={0} aria-label="Held-out test metrics">
          <table className="cs-table">
            <caption>Final model on the held-out test set</caption>
            <thead><tr><th>AUROC</th><th>AUPRC</th><th>F1</th><th>Precision</th><th>Recall</th></tr></thead>
            <tbody><tr><td>0.585</td><td>0.661</td><td>0.701</td><td>0.692</td><td>0.711</td></tr></tbody>
          </table>
        </div>
        <p>The gap between cross-validated and held-out AUROC is the honest headline: with 311 patients from one centre, there's signal (especially in the health record and kidney and pancreas radiomics), but the next step is a larger, multi-centre cohort and predicting each complication individually rather than the composite.</p>
        <Artifact src="/work/tmic-poster.webp" alt="Research poster: AI for Prediction of Post-Pancreatectomy Textbook Outcomes in Pancreatic Ductal Adenocarcinoma, with methodology diagram and results" caption="First-place poster, 2026 Undergraduate BME Research Symposium" href="/papers/medical-imaging-poster.pdf" />
        <Photos items={[
          { src: "/images/tmic-poster-presenting.webp", alt: "Steven presenting the textbook-outcome poster at the BME Research Symposium", caption: "Presenting at the 2026 Undergraduate BME Research Symposium", wide: true },
          { src: "/images/tmic-award-first-place.webp", alt: "Steven receiving the first-place award at the symposium", caption: "First place" },
        ]} />
        <p className="cs-fine">Lead author, with clinical and engineering co-authors listed on the poster. Earlier in the lab I built a cardiac-outcome model fusing a DenseNet on MRI with XGBoost on tabular data (75 patients, AUC 0.70). All figures here are aggregate; no patient data is shown.</p>
      </Section>
    </>
  ),
};

export const CASES = { ibotta, chipt, tmic };
export const CASE_ORDER: CaseStudy["id"][] = ["ibotta", "chipt", "tmic"];
