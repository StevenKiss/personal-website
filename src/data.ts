// All portfolio content lives here so the layout code stays content-free.

export const CONTACT = {
  email: "steventkiss@gmail.com",
  linkedin: "https://linkedin.com/in/steven-kiss",
  github: "https://github.com/StevenKiss",
};

export const SUMMIT_FT = 19341;
export const TRAILHEAD_FT = 2600;

export interface Bolt { n: string; l: string }
export interface Route {
  org: string;
  role: string;
  when: string;
  where: string;
  grade: string;
  bolts: Bolt[];
  pitches: string[];
  rack: string[];
}
export interface Zone {
  id: string;
  camp: string;
  name: string;
  alt: string;
  bg: string;
  accent: string;
  ridge: string;
  blurb: string;
  routes: Route[];
}

const RIDGES = [
  "M0 90 L0 64 L120 40 L230 56 L340 22 L450 48 L580 34 L700 60 L820 28 L950 50 L1060 16 L1180 42 L1300 30 L1440 52 L1440 90 Z",
  "M0 90 L0 50 L160 30 L300 58 L420 36 L560 62 L700 24 L840 46 L980 32 L1120 60 L1260 38 L1440 56 L1440 90 Z",
  "M0 90 L0 58 L110 46 L260 66 L400 40 L520 52 L660 20 L780 44 L920 36 L1060 64 L1200 30 L1330 46 L1440 34 L1440 90 Z",
  "M0 90 L0 46 L140 62 L290 34 L430 54 L570 28 L720 58 L860 40 L1000 66 L1140 36 L1290 54 L1440 42 L1440 90 Z",
];

// Ordered summit → trailhead, matching the page top → bottom.
export const ZONES: Zone[] = [
  {
    id: "arctic",
    camp: "CAMP 5",
    name: "Arctic Summit",
    alt: "16,500 – 19,341 FT",
    bg: "#16213a",
    accent: "#a9d2f0",
    ridge: RIDGES[0],
    blurb: "Thin air and open questions. Graduate research on how language models build and use knowledge.",
    routes: [
      {
        org: "MI.N.DS Lab, Purdue",
        role: "Graduate Researcher",
        when: "Aug 2026 – Present",
        where: "West Lafayette, IN",
        grade: "Project",
        bolts: [
          { n: "4", l: "LLMs compared on same-name entity recall" },
          { n: "3,600", l: "model responses with matched controls" },
        ],
        pitches: [
          "Researching LLM-based knowledge graph construction from unstructured text, and when graph retrieval beats plain RAG.",
          "Evaluated reasoning effort and analyzed token-level attention with PyTorch and vLLM.",
        ],
        rack: ["PyTorch", "vLLM", "Neo4j", "Knowledge Graphs"],
      },
    ],
  },
  {
    id: "alpine",
    camp: "CAMP 4",
    name: "Alpine Desert",
    alt: "13,200 – 16,500 FT",
    bg: "#2a2422",
    accent: "#e3ad72",
    ridge: RIDGES[1],
    blurb: "Exposed, technical terrain at production scale. Back home in Colorado, fine-tuning LLMs as recommenders.",
    routes: [
      {
        org: "Ibotta",
        role: "Machine Learning Intern",
        when: "May – Aug 2026",
        where: "Denver, CO",
        grade: "5.12c",
        bolts: [
          { n: "38.6%", l: "Recall@10 vs 4.3% popularity baseline" },
          { n: "100K+", l: "offer groups encoded as semantic IDs" },
          { n: "+0.05", l: "NDCG@4 for linked-account users" },
        ],
        pitches: [
          "Fine-tuned Llama 3.2-1B with 4-bit QLoRA for generative next-offer recommendation.",
          "Built hierarchical semantic IDs with residual k-means, plus versioned PySpark / Delta Lake pipelines.",
          "Trie-constrained beam search with KV-cache reordering, so the model only recommends real catalog items.",
        ],
        rack: ["Llama 3.2", "QLoRA", "PySpark", "Delta Lake", "MLflow"],
      },
    ],
  },
  {
    id: "moorland",
    camp: "CAMP 3",
    name: "Heath & Moorland",
    alt: "9,200 – 13,200 FT",
    bg: "#272231",
    accent: "#cfb0e0",
    ridge: RIDGES[2],
    blurb: "The trees thin out and the views open up. Two research labs, two first-place finishes.",
    routes: [
      {
        org: "AI Forge — ChiPT",
        role: "Undergraduate Researcher",
        when: "Sept 2025 – May 2026",
        where: "West Lafayette, IN",
        grade: "5.12a",
        bolts: [
          { n: "1st", l: "place, AI Forge Showcase ($1,000)" },
          { n: "96%", l: "document Recall@10 on 600+ test queries" },
          { n: "100+", l: "students using it in a live course" },
        ],
        pitches: [
          "Co-built ChiPT, a four-service FastAPI course Q&A platform with instructor-reviewed AI answers.",
          "PDF-to-Markdown ingestion, semantic chunking, and Milvus vector search with clickable citations.",
          "A self-improving loop: every approved answer is embedded back into the knowledge base.",
        ],
        rack: ["FastAPI", "Milvus", "Qwen3 Embeddings", "RAG"],
      },
      {
        org: "TMIC Lab",
        role: "Undergraduate Researcher",
        when: "Sept 2025 – May 2026",
        where: "West Lafayette, IN",
        grade: "5.11d",
        bolts: [
          { n: "311", l: "patient CT cohort" },
          { n: "1st", l: "place, 2026 Undergrad BME Research Symposium" },
        ],
        pitches: [
          "CT preprocessing, radiomic feature extraction, and 3D CNN pipelines to predict postoperative outcomes.",
          "Five-fold CV and out-of-fold stacking to fuse clinical and radiomic signals.",
        ],
        rack: ["PyTorch", "TotalSegmentator", "PyRadiomics", "3D CNN"],
      },
    ],
  },
  {
    id: "rainforest",
    camp: "CAMP 2",
    name: "Rainforest",
    alt: "6,000 – 9,200 FT",
    bg: "#12261c",
    accent: "#93d6a4",
    ridge: RIDGES[3],
    blurb: "Where the real climbing starts. First industry role, first team to lead.",
    routes: [
      {
        org: "Kimberly-Clark",
        role: "Data Science Intern",
        when: "June – Aug 2025",
        where: "Remote",
        grade: "5.10c",
        bolts: [
          { n: "100+", l: "manual hours automated each year" },
          { n: "99.5%", l: "of conversion factors matched" },
        ],
        pitches: [
          "Built a one-click Python ETL script that Kimberly-Clark adopted for Scope 3 emissions reporting.",
          "Validated conversion logic against the prior annual report.",
        ],
        rack: ["Python", "pandas", "ETL"],
      },
      {
        org: "The Data Mine",
        role: "Project Manager",
        when: "Aug 2025 – May 2026",
        where: "West Lafayette, IN",
        grade: "5.10a",
        bolts: [{ n: "12", l: "person team led, sponsored by Kimberly-Clark" }],
        pitches: [
          "Led the team to find the plants and products contributing most to carbon emissions.",
          "Ran Agile delivery and stakeholder updates.",
        ],
        rack: ["Agile", "Leadership", "Data Science"],
      },
    ],
  },
];

export interface Crag { name: string; grade: string; desc: string; rack: string[]; href?: string }
export const CRAGS: Crag[] = [
  { name: "DoodleVault", grade: "V5", desc: "A crowdsourced doodle app. People sketch prompted objects and every stroke becomes labeled training data.", rack: ["React", "TypeScript", "Firebase"] },
  { name: "Hanzi Vocab", grade: "V4", desc: "A Chinese vocab flashcard app with stroke-order data, plus a vocab extractor that builds the decks.", rack: ["Expo", "React Native", "Python"] },
  { name: "10-K → Knowledge Graph", grade: "V6", desc: "Extracts a temporal knowledge graph of companies, people, products and geographies from SEC 10-K filings.", rack: ["Python", "Neo4j", "llama.cpp"] },
  { name: "Internship Radar", grade: "V3", desc: "A zero-model job pipeline that runs on GitHub Actions every two hours, deduping postings into a daily digest.", rack: ["Python", "GitHub Actions", "Sheets API"] },
];

export interface Paper { kind: string; title: string; desc: string; href?: string }
export const PAPERS: Paper[] = [
  { kind: "POSTER · LEAD AUTHOR · 1ST PLACE", title: "AI for Prediction of Post-Pancreatectomy Textbook Outcomes", desc: "A multimodal model that fuses health records with organ-level CT radiomics across 311 patients. The best fusion reached 0.72 cross-validated AUROC.", href: "/papers/medical-imaging-poster.pdf" },
  { kind: "POSTER · CO-DEVELOPER", title: "Scalable Human-in-the-Loop RAG Knowledge Assistance", desc: "ChiPT applied to workforce training: instructor-verified AI answers grounded in company documents, built on FastAPI, Qwen3 and Milvus Lite.", href: "/papers/rag-chipt-poster.pdf" },
  { kind: "POSTER · TEAM LEAD · NSIC", title: "US Weather, Optics & Laser Data: Unsupervised ML", desc: "Temporal K-means with Hungarian matching to track atmospheric clusters across a year of NSIC data.", href: "/papers/nsic-poster.pdf" },
  { kind: "PAPER · TEAM OF 5", title: "Isolating Real Concept Drift in Streaming Data", desc: "Two new metrics, DIH and KLAUC, that separate real drift from virtual drift and predict when online learning pays off.", href: "/papers/concept-drift.pdf" },
  { kind: "PAPER · TEAM PROJECT · OWN WRITE-UP", title: "Adaptive Block Metropolis-Hastings Sampling for Text Generation", desc: "An inference-time sampler on Llama 3.2 1B that optimizes whole-sequence quality, diversity and safety.", href: "/papers/adaptive-mh-sampling.pdf" },
];

export interface Hobby { id: string; title: string; text: string; spots: string[]; photo: string }
export const HOBBIES: Hobby[] = [
  { id: "climbing", title: "Rock Climbing", photo: "/images/climbing.webp", text: "I've been hooked since senior year of high school. I love outdoor lead and top rope most, and I boulder too. Shelf Road is my home crag and Poudre Canyon is a close second. I've also crack climbed at Indian Creek and spent a weekend at Red River Gorge with friends from Purdue.", spots: ["Shelf Road", "Poudre Canyon", "Indian Creek", "Red River Gorge"] },
  { id: "skiing", title: "Skiing", photo: "/images/skiing.webp", text: "I've been skiing since before I could walk. Breckenridge is my go-to, and Horseshoe Bowl is still my favorite run: it was my first double black, and I skied it with my dad. Lately I'm learning to snowboard too.", spots: ["Breckenridge", "Horseshoe Bowl"] },
  { id: "biking", title: "Mountain Biking", photo: "/images/biking.webp", text: "Biking has always been how my dad and I bond. We started on the backyard trails and moved on to road trips. Fruita is my favorite Colorado spot, and Captain Ahab's in Moab is my top ride.", spots: ["Fruita", "Moab", "Santa Fe"] },
  { id: "gym", title: "Gym", photo: "/images/gym.webp", text: "It started with home equipment I bought in high school. Now it's the part of my week that keeps my head clear. Favorite day: back and biceps.", spots: ["Back & biceps"] },
  { id: "travel", title: "Travel", photo: "/images/travel.webp", text: "With family in Hungary, I grew up exploring Central and Southeastern Europe, and Croatia is my favorite. I watched the sunrise from the top of Mount Fuji, studied abroad in Taiwan, traveled solo in Hong Kong, and most recently summited Kilimanjaro. That climb is what this site is built on.", spots: ["Hungary", "Croatia", "Mt. Fuji", "Taiwan", "Kilimanjaro"] },
];

// Altitude bands for the live altimeter, ordered trailhead → summit.
export const BANDS = [
  { name: "Cultivation", top: 6000 },
  { name: "Rainforest", top: 9200 },
  { name: "Heath & Moorland", top: 13200 },
  { name: "Alpine Desert", top: 16500 },
  { name: "Arctic Summit", top: SUMMIT_FT },
];
