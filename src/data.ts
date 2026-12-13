// All portfolio content lives here so the layout code stays content-free.

export const CONTACT = {
  email: "steventkiss@gmail.com",
  linkedin: "https://linkedin.com/in/steven-kiss",
  github: "https://github.com/StevenKiss",
};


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
  caseStudy?: string;
  links?: { label: string; href: string }[];
  photos?: { src: string; alt: string }[];
}
export interface Zone {
  id: string;
  camp: string;
  name: string;
  alt: string;
  accent: string;
  blurb: string;
  routes: Route[];
}

// Lemosho route camps, oldest → newest. Each camp is one chapter (see context/kilimanjaro-lemosho.md).
export const ZONES: Zone[] = [
  {
    id: "shira1",
    camp: "DAY 1",
    name: "Shira 1 Camp",
    alt: "11,844 FT · SHIRA PLATEAU",
    accent: "#93d6a4",
    blurb: "An easy first walk across the plateau to start acclimatizing. Where my climb started too: chip design at MITRE before college, then my first research team.",
    routes: [
      {
        org: "The MITRE Corporation",
        role: "Semiconductor Summer Intern",
        when: "Jun – Aug 2022",
        where: "Colorado Springs, CO",
        grade: "5.9",
        bolts: [
          { n: "50 MHz", l: "ring-oscillator ASIC designed and simulated" },
          { n: "3", l: "EDA tools learned: Xschem, Netgen, OpenLane" },
        ],
        pitches: [
          "Developed an application-specific integrated circuit (ASIC) for a transistor-based ring oscillator.",
          "Ran circuit simulations, schematic and layout design, and clock-signal propagation for a 50 MHz oscillator.",
          "Mentored a co-worker on semiconductor design and verification methods.",
        ],
        rack: ["Verilog", "Xschem", "Netgen", "OpenLane"],
      },
      {
        org: "National Space Intelligence Center",
        links: [{ label: "Poster (PDF)", href: "/papers/nsic-poster.pdf" }],
        role: "Undergraduate Researcher · Team Lead",
        when: "Jan – May 2025",
        where: "via The Data Mine · West Lafayette, IN",
        grade: "5.10b",
        bolts: [
          { n: "60%+", l: "overlap between discovered clusters and U.S. biomes" },
          { n: "GMM", l: "best match to U.S. biomes of 5 methods compared" },
        ],
        pitches: [
          "Compared K-means, hierarchical clustering, DBSCAN, ST-DBSCAN and Gaussian mixture models on continental U.S. weather, optics and laser data; Gaussian mixture models mirrored U.S. biomes best.",
          "Built a temporal clustering algorithm that tracks monthly cluster evolution through a global cluster pool and a similarity threshold.",
          "Delivered recommendations on where optical and laser-driven devices perform best.",
        ],
        rack: ["Python", "scikit-learn", "Clustering", "Geospatial"],
      },
    ],
  },
  {
    id: "shira2",
    camp: "DAY 2",
    name: "Shira 2 Camp",
    alt: "12,631 FT · HEATH & MOORLAND",
    accent: "#cfb0e0",
    blurb: "Past Cathedral Peak, with Mount Meru on the horizon at sunset. My first industry internship, then leading the team that carried the work on.",
    routes: [
      {
        org: "Kimberly-Clark",
        role: "Data Science Intern",
        when: "Jun – Aug 2025",
        where: "Remote",
        grade: "5.10d",
        bolts: [
          { n: "100+", l: "manual hours automated each year" },
          { n: "99.5%", l: "of conversion factors matched" },
        ],
        pitches: [
          "Built a one-click Python ETL script that Kimberly-Clark adopted for Scope 3 emissions reporting.",
          "Validated conversion logic against the prior annual report.",
          "Tuned tree-based models (CatBoost, XGBoost) to forecast outcomes from structured features.",
          "Unified SAP and Sphera data into one sustainability-actions template, ending one-by-one uploads.",
        ],
        rack: ["Python", "pandas", "XGBoost", "CatBoost", "ETL"],
      },
      {
        org: "The Data Mine × Kimberly-Clark",
        role: "Project Manager",
        when: "Aug 2025 – May 2026",
        where: "West Lafayette, IN",
        grade: "5.10a",
        bolts: [{ n: "12", l: "person team led on carbon-emissions analysis" }],
        pitches: [
          "Led the team to find the plants and products contributing most to carbon emissions.",
          "Ran Agile delivery with sub-teams and stakeholder updates, which cut missed deadlines.",
        ],
        rack: ["Agile", "Leadership", "Data Science"],
      },
    ],
  },
  {
    id: "barranco",
    camp: "DAY 3 · VIA LAVA TOWER (15,091 FT)",
    name: "Barranco Camp",
    alt: "12,795 FT · ALPINE DESERT",
    accent: "#e3ad72",
    blurb: "Climb high, sleep low: lunch at Lava Tower, then down under the Barranco Wall. Two research labs at once, and two first-place finishes.",
    routes: [
      {
        org: "AI Forge — ChiPT", caseStudy: "/work/chipt/",
        links: [{ label: "Poster (PDF)", href: "/papers/rag-chipt-poster.pdf" }, { label: "Presentation (video)", href: "https://vimeo.com/1179604296#t=3m25s" }],
        photos: [{ src: "/images/chipt-team-first-place.webp", alt: "The ChiPT team with their first-place award" }, { src: "/images/chipt-stage-presentation.webp", alt: "Presenting ChiPT on stage at the AI Forge Showcase" }],
        role: "Undergraduate Researcher · Co-developer",
        when: "Sept 2025 – May 2026",
        where: "West Lafayette, IN",
        grade: "5.12a",
        bolts: [
          { n: "1st", l: "place, AI Forge Showcase ($1,000)" },
          { n: "96%", l: "document Recall@10 on 600+ test queries" },
          { n: "100+", l: "students using it in a live course" },
        ],
        pitches: [
          "Co-built ChiPT, a course Q&A platform where instructors review AI-drafted, source-cited answers before students see them.",
          "Rebuilt its vector database around one shared Milvus instance with per-class collections, ending multi-worker crashes, and migrated the app to a multi-class platform.",
          "Added PDF ingestion with click-to-open citations; batched vector inserts raised document ingestion success from 90% to 98%.",
          "Led the poster and pitch that won first place at Purdue's AI Forge Showcase.",
        ],
        rack: ["FastAPI", "Milvus", "Qwen3 Embeddings", "RAG"],
      },
      {
        org: "TMIC Lab", caseStudy: "/work/tmic/",
        links: [{ label: "Poster (PDF)", href: "/papers/medical-imaging-poster.pdf" }],
        photos: [{ src: "/images/tmic-award-first-place.webp", alt: "Receiving first place at the BME Research Symposium" }, { src: "/images/tmic-poster-presenting.webp", alt: "Presenting the poster at the symposium" }],
        role: "Undergraduate Researcher",
        when: "Sept 2025 – May 2026",
        where: "West Lafayette, IN",
        grade: "5.11d",
        bolts: [
          { n: "1st", l: "place, 2026 Undergrad BME Research Symposium" },
          { n: "311", l: "patient CT cohort" },
          { n: "0.72", l: "cross-validated AUROC, best fusion model" },
        ],
        pitches: [
          "CT preprocessing, radiomic feature extraction, and 3D CNN pipelines to predict outcomes after pancreatic surgery.",
          "Five-fold CV and out-of-fold stacking to fuse clinical and radiomic signals.",
          "Earlier: a cardiac-outcome model fusing DenseNet (MRI) with XGBoost (tabular) on 75 patients, AUC 0.70.",
        ],
        rack: ["PyTorch", "TotalSegmentator", "PyRadiomics", "XGBoost"],
      },
    ],
  },
  {
    id: "barafu",
    camp: "DAYS 4–5 · VIA BARRANCO WALL & KARANGA",
    name: "Barafu Camp",
    alt: "15,331 FT · SUMMIT BASE CAMP",
    accent: "#a9d2f0",
    blurb: "Up the Barranco Wall, across Karanga, to the last camp before the summit. LLMs in production at Ibotta, now building knowledge graphs from SEC 10-K filings.",
    routes: [
      {
        org: "Ibotta", caseStudy: "/work/ibotta/",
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
      {
        org: "MI.N.DS Lab, Purdue",
        role: "Graduate Researcher",
        when: "Aug 2026 – Present",
        where: "West Lafayette, IN",
        grade: "Project",
        bolts: [
          { n: "10-K", l: "Corpus2Graph turns SEC 10-K filings into searchable knowledge graphs" },
          { n: "3", l: "filings selected for the benchmark · Apple, NVIDIA and AMD" },
        ],
        pitches: [
          "We want to map how risk spreads through the market. If one supplier stops shipping, which companies depend on it indirectly? Answering that starts with getting the links between companies right.",
          "Our benchmark checks which relationships a model recovers, which it misses and whether it gets the direction right. A scorer checks that each quote appears in the filing. A reviewer checks that it supports the claim.",
          "I analyzed how models handle shared names and follow relationships across passages. These controlled tests help us spot two different failures — leaving someone out and assigning their facts to someone else.",
          "We’re preparing to compare one-pass extraction, critique and revision, and a staged approach. Live comparisons on the three filings are pending.",
        ],
        rack: ["PyTorch", "vLLM", "Neo4j", "Knowledge Graphs"],
      },
    ],
  },
];

export interface Crag { name: string; grade: string; when: string; desc: string; points: string[]; rack: string[]; href?: string; hrefLabel?: string; private?: string }
export const CRAGS: Crag[] = [
  {
    name: "RepML", grade: "V6", when: "Nov – Dec 2026",
    desc: "An adaptive gym for ML interview prep: seven skills, from LeetCode to ML system design, trained like muscle groups with a daily workout.",
    points: [
      "An adaptive coach picks each day's exercises from 4,000+ free problems, mixing new work with spaced review.",
      "Strength, streaks, XP and skill trees, all derived from rated attempts, drive an anatomical body that grows.",
      "Owner-only Firebase data with 100+ tests; the guest demo runs the real engine on sample data.",
    ],
    rack: ["React 19", "TypeScript", "Firebase", "Cloudflare Workers"],
    href: "https://repml.steventkiss.com/guest", hrefLabel: "Try the guest demo",
  },
  {
    name: "Rebalancer", grade: "V6", when: "Aug 2026 – Present",
    desc: "A serverless worker that rebalances my dad’s brokerage position just before market close. Live since September 2026.",
    points: [
      "Practice and live modes share one pipeline right up to the order boundary, so every live trade follows a path that already ran clean in practice.",
      "Fail-closed by design: each order is submitted at most once, and any ambiguous result stops for manual review instead of retrying.",
      "Live trading sits behind MFA-gated access, account allowlists, size limits and an emergency stop, with 180+ tests.",
    ],
    rack: ["Python", "Cloudflare Workers", "Durable Workflows", "D1", "Schwab API"],
    private: "Private repository",
  },
  {
    name: "DoodleVault", grade: "V5", when: "Mar – Jul 2025",
    desc: "A drawing-dataset creator: anyone can sketch labeled doodles that come out ready for ML training.",
    points: [
      "Touch-friendly canvas with brush and eraser that auto-resizes drawings to 28×28 grayscale arrays.",
      "QR codes and share links let anyone contribute without an account.",
      "Dashboard with drag-and-drop prompts, live submission stats, and CSV / JSON-tensor / PNG-ZIP exports.",
    ],
    rack: ["React 18", "TypeScript", "Firebase", "TanStack Query", "Tailwind"],
    href: "https://doodlevault.steventkiss.com/try", hrefLabel: "Try drawing live",
  },
  {
    name: "Hanzi Practice App", grade: "V5", when: "Dec 2024 – Mar 2025",
    desc: "A mobile app for Chinese learners at Purdue: personal flashcards, stroke-by-stroke writing practice, and vocab extraction.",
    points: [
      "HanziWriter stroke guidance with live feedback and progress tracking.",
      "A Flask backend that parses class DOCX vocab lists into flashcard sets.",
      "Card flips, swipe-to-sort, shuffle and undo built with the Animated API.",
    ],
    rack: ["React Native", "Expo", "Firebase", "Flask", "Python"],
    href: "https://vocab.steventkiss.com", hrefLabel: "Try the app live",
  },
  {
    name: "Shell Interpreter", grade: "V6", when: "Mar – Apr 2025",
    desc: "A UNIX shell combining Bash and csh features, written from scratch.",
    points: [
      "Pipes, I/O redirection, subshells, wildcards, environment variables and process substitution.",
      "Signal handling for Ctrl-C with no zombie processes.",
      "Custom line editor with history, cursor control and path autocompletion.",
    ],
    rack: ["C++", "Flex", "Bison", "UNIX"],
  },
  {
    name: "Simple C Compiler", grade: "V6", when: "Oct – Dec 2024",
    desc: "A compiler for a subset of C that emits x86-64 assembly and builds real executables.",
    points: [
      "Lexing and parsing with Lex and Yacc.",
      "Code generation for functions, loops and conditionals.",
    ],
    rack: ["C", "x86-64", "Lex", "Yacc"],
  },
  {
    name: "Internship Radar", grade: "V3", when: "Nov 2026 – Present",
    desc: "A job collector that makes no AI calls. Twice a day it reads eleven public internship feeds, removes duplicates across boards, and queues fresh postings for review.",
    points: [
      "Deduplicates by exact URL and requisition ID, never by fuzzy title matching, and strips tracking parameters.",
      "Fails closed: if any source fails, nothing is written, and every write is read back and replanned to prove a rerun would add zero rows.",
      "A Cloudflare cron triggers GitHub Actions, with one UTC schedule that handles daylight saving time.",
    ],
    rack: ["Python", "GitHub Actions", "Cloudflare Workers", "Sheets API"],
    private: "Private repo",
  },
  {
    name: "E-Commerce Platform", grade: "V3", when: "Oct – Dec 2023",
    desc: "A multi-threaded client-server marketplace with buyer-seller messaging.",
    points: [
      "Real-time messaging over a multi-threaded server.",
      "Custom GUI and persistent storage that survives restarts.",
    ],
    rack: ["Java", "Multithreading", "Sockets", "Swing"],
  },
];

export interface Paper { kind: string; title: string; desc: string; href?: string }
export const PAPERS: Paper[] = [
  { kind: "POSTER · LEAD AUTHOR · 1ST PLACE", title: "AI for Prediction of Post-Pancreatectomy Textbook Outcomes", desc: "A multimodal model that fuses health records with organ-level CT radiomics across 311 patients. The best fusion reached 0.72 cross-validated AUROC.", href: "/papers/medical-imaging-poster.pdf" },
  { kind: "POSTER · CO-DEVELOPER", title: "Scalable Human-in-the-Loop RAG Knowledge Assistance", desc: "ChiPT applied to workforce training: instructor-verified AI answers grounded in company documents, built on FastAPI, Qwen3 and Milvus Lite.", href: "/papers/rag-chipt-poster.pdf" },
  { kind: "POSTER · TEAM LEAD · NSIC", title: "US Weather, Optics & Laser Data: Unsupervised ML", desc: "Temporal K-means with Hungarian matching to track atmospheric clusters across a year of NSIC data.", href: "/papers/nsic-poster.pdf" },
  { kind: "PAPER · TEAM OF 5", title: "Isolating Real Concept Drift in Streaming Data", desc: "Two new metrics, DIH and KLAUC, that separate real drift from virtual drift and predict when online learning pays off.", href: "/papers/concept-drift.pdf" },
  { kind: "PAPER · TEAM PROJECT · OWN WRITE-UP", title: "Adaptive Block Metropolis-Hastings Sampling for Text Generation", desc: "An inference-time sampler on Llama 3.2 1B that optimizes whole-sequence quality, diversity and safety.", href: "/papers/adaptive-mh-sampling.pdf" },
];

/* Coursework from the Purdue transcript (CS, math, statistics, data science). */
export interface Course { code: string; title: string; grade: string; grad?: boolean }
export interface CourseGroup { name: string; courses: Course[] }
export const GPA = "3.91";
export const COURSE_GROUPS: CourseGroup[] = [
  {
    name: "Machine learning & AI",
    courses: [
      { code: "CS 58700", title: "Foundations of Deep Learning", grade: "A+", grad: true },
      { code: "CS 57800", title: "Statistical Machine Learning", grade: "A", grad: true },
      { code: "CS 59000", title: "Applied GenAI Research", grade: "A+", grad: true },
      { code: "CS 37300", title: "Data Mining & Machine Learning", grade: "A+" },
      { code: "CS 47100", title: "Artificial Intelligence", grade: "A" },
      { code: "CS 49000", title: "Applied GenAI Research", grade: "A" },
      { code: "CS 55700", title: "Reinforcement Learning", grade: "In progress", grad: true },
      { code: "CS 57000", title: "Computer Vision with Deep Learning", grade: "Spring 2027", grad: true },
      { code: "CS 59300", title: "Machine Learning Systems", grade: "Spring 2027", grad: true },
    ],
  },
  {
    name: "Algorithms & theory",
    courses: [
      { code: "CS 38100", title: "Analysis of Algorithms", grade: "A" },
      { code: "CS 25100", title: "Data Structures & Algorithms", grade: "A-" },
      { code: "CS 18200", title: "Foundations of Computer Science", grade: "A-" },
      { code: "CS 58000", title: "Algorithm Design, Analysis & Implementation", grade: "In progress", grad: true },
    ],
  },
  {
    name: "Systems & software",
    courses: [
      { code: "CS 25200", title: "Systems Programming", grade: "A" },
      { code: "CS 25000", title: "Computer Architecture", grade: "A" },
      { code: "CS 18000", title: "Problem Solving & OO Programming", grade: "A" },
      { code: "CS 19300", title: "Tools", grade: "A" },
      { code: "CS 24000", title: "Programming in C", grade: "B" },
      { code: "CS 53600", title: "Data Communication & Computer Networks", grade: "B+", grad: true },
      { code: "CS 50200", title: "Compilers & Programming Systems", grade: "Spring 2027", grad: true },
      { code: "CS 54100", title: "Database Systems", grade: "Spring 2027", grad: true },
    ],
  },
  {
    name: "Math & statistics",
    courses: [
      { code: "MA 26100", title: "Multivariate Calculus", grade: "A" },
      { code: "MA 26500", title: "Linear Algebra", grade: "A" },
      { code: "STAT 41600", title: "Probability", grade: "A-" },
      { code: "STAT 35000", title: "Intro to Statistics", grade: "A-" },
      { code: "MA 16500 / 16600", title: "Calculus I & II", grade: "AP credit" },
    ],
  },
  {
    name: "Data science practice",
    courses: [
      { code: "TDM 10100", title: "The Data Mine Seminar I", grade: "A+" },
      { code: "TDM 10200", title: "The Data Mine Seminar II", grade: "A+" },
      { code: "TDM 21200", title: "Corporate Partners (Kimberly-Clark)", grade: "A" },
      { code: "CS 36100", title: "Great Issues in Computer Science", grade: "A" },
    ],
  },
];

export interface Hobby { id: string; title: string; text: string; spots: string[]; photos: { src: string; focus?: string }[] }
export const HOBBIES: Hobby[] = [
  { id: "travel", title: "Travel", photos: [{ src: "/images/madeira-ridge-jump.webp" }, { src: "/images/kilimanjaro-glacier-arms-up.webp" }, { src: "/images/madeira-coast-overlook.webp", focus: "50% 40%" }, { src: "/images/kilimanjaro-team-camp-sign.webp", focus: "50% 45%" }, { src: "/images/portrait-alpine-lake.webp", focus: "50% 30%" }, { src: "/images/travel.webp" }, { src: "/images/travel-2.webp" }], text: "With family in Hungary, I grew up exploring Central and Southeastern Europe, and Croatia is still a favorite. I watched the sunrise from the top of Mount Fuji, studied abroad in Taiwan, traveled solo in Hong Kong, and summited Kilimanjaro, the climb this site is built on. This summer I explored Portugal and hiked Madeira's ridgelines. Next up this winter: Denmark, Sweden and Norway, heading as far north as Tromsø and the Lofoten Islands to hike and, with luck, see the northern lights.", spots: ["Hungary", "Croatia", "Mt. Fuji", "Taiwan", "Kilimanjaro", "Madeira", "Up next: Tromsø & Lofoten"] },
  { id: "skiing", title: "Skiing", photos: [{ src: "/images/skiing.webp" }], text: "I've been skiing since before I could walk. Breckenridge is my go-to, and Horseshoe Bowl is still my favorite run: it was my first double black, and I skied it with my dad. Lately I'm learning to snowboard too.", spots: ["Breckenridge", "Horseshoe Bowl"] },
  { id: "biking", title: "Mountain Biking", photos: [{ src: "/images/biking-with-dad.webp", focus: "35% 50%" }, { src: "/images/biking.webp" }, { src: "/images/biking-2.webp" }], text: "Biking has always been how my dad and I bond. We started on the backyard trails and moved on to road trips. Fruita is my favorite Colorado spot, and Captain Ahab's in Moab is my top ride.", spots: ["Fruita", "Moab", "Santa Fe"] },
  { id: "running", title: "Running", photos: [{ src: "/images/running-pikes-peak-summit.webp", focus: "50% 45%" }, { src: "/images/running-predawn-city-lights.webp" }], text: "I've run a good number of half marathons, and my best official time is 1:28. Beyond that, I've run two unofficial marathons and an unofficial ultramarathon up Pikes Peak.", spots: ["Half marathon best · 1:28", "2 marathons", "Pikes Peak ultra"] },
  { id: "gym", title: "Gym", photos: [{ src: "/images/gym.webp" }, { src: "/images/gym-2.webp" }], text: "It started with home equipment I bought in high school. Now it's the part of my week that keeps my head clear. Favorite day: back and biceps.", spots: ["Back & biceps"] },
  { id: "climbing", title: "Rock Climbing", photos: [{ src: "/images/climbing.webp", focus: "50% 6%" }, { src: "/images/climbing-2.webp" }, { src: "/images/climbing-3.webp" }], text: "I've been hooked since senior year of high school. I love outdoor lead and top rope most, and I boulder too. Shelf Road is my home crag and Poudre Canyon is a close second. I've also crack climbed at Indian Creek and spent a weekend at Red River Gorge with friends from Purdue.", spots: ["Shelf Road", "Poudre Canyon", "Indian Creek", "Red River Gorge"] },
];
