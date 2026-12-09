export const profile = {
  name: "Bharat More",
  role: "AI & Full-Stack Software Engineer",
  shortRole: "AI × Full-Stack",
  intro:
    "I turn manual operations into AI agents, automations, and full-stack web apps — systems with explicit state, useful interfaces, and feedback loops that keep working after the demo.",
  education: "B.Tech — Information Technology / Computer Engineering",
  availability: "Open to AI & Full-Stack roles",
  location: "Pune, India",
  email: "more2012b@gmail.com",
  phone: "+91 9359612758",
  phoneHref: "+919359612758",
  github: "https://github.com/Bharat431",
  linkedin: "https://www.linkedin.com/in/bharat-more22",
} as const;

export const navLinks = [
  { index: "01", label: "About", href: "#top" },
  { index: "02", label: "Project", href: "#work" },
  { index: "03", label: "Capabilities", href: "#capabilities" },
  { index: "04", label: "Trajectory", href: "#trajectory" },
  { index: "05", label: "Contact", href: "#contact" },
] as const;

export const heroStats = [
  { value: "05", label: "Featured systems" },
  { value: "18", label: "Core technologies" },
  { value: "AI × WEB", label: "Build focus" },
] as const;

export type ProjectVisual =
  | "outreach"
  | "config"
  | "finance"
  | "portfolio"
  | "clip"
  | "predictive";

export type Project = {
  index: string;
  title: string;
  category: string;
  summary: string;
  details: string;
  stack: string[];
  repo?: string;
  demo: string | null;
  demoLabel?: string;
  titleHref?: string;
  status: string;
  metric: { label: string; value: string };
  visual: ProjectVisual;
  featured?: boolean;
};

export const projects: Project[] = [
  {
    index: "01",
    title: "AI Email Automation System",
    category: "AI Orchestration × Full-Stack",
    summary:
      "A full-stack outreach workflow that extracts candidates from Excel / CSV files, builds context-aware sequences, and dispatches personalized email at scale.",
    details:
      "React interface over a FastAPI + LangChain / LangGraph pipeline. Bulk candidate ingestion, generation state, dispatch controls, and delivery feedback in one operator console.",
    stack: ["React", "Python", "FastAPI", "LangChain", "LangGraph"],
    repo: "https://github.com/Bharat431?tab=repositories",
    demo: null,
    status: "Featured build",
    metric: { label: "Pipeline", value: "CSV → dispatch" },
    visual: "outreach",
    featured: true,
  },
  {
    index: "02",
    title: "Financial Expense Tracker",
    category: "Data Analysis × Google Sheets",
    summary:
      "A personal finance tracker that turns raw expense entries into a clean, categorized view of monthly spending, budget usage, and where the money actually goes.",
    details:
      "Built end-to-end in Google Sheets: a structured transaction log, category taxonomy, SUMIFS / QUERY rollups, pivot summaries, and a dashboard that compares budget vs. actual at a glance.",
    stack: ["Google Sheets", "Data Analysis", "Pivot Tables", "SUMIFS", "Dashboarding"],
    demo:
      "https://docs.google.com/spreadsheets/d/e/2PACX-1vTjDZeyka1YzJbTQzNZSFT0JQyByeDtkpjA8VEw-vax3uBo_R5VpgpstMn4QnEdQxGfJuWBP3OXwImz/pubhtml?gid=0&single=true",
    demoLabel: "Open dashboard",
    titleHref:
      "https://docs.google.com/spreadsheets/d/e/2PACX-1vTjDZeyka1YzJbTQzNZSFT0JQyByeDtkpjA8VEw-vax3uBo_R5VpgpstMn4QnEdQxGfJuWBP3OXwImz/pubhtml?gid=0&single=true",
    status: "Google Sheets build",
    metric: { label: "Output", value: "Spend → insight" },
    visual: "finance",
  },
  {
    index: "03",
    title: "Interactive Developer Portfolio",
    category: "Creative Engineering • WebGL",
    summary:
      "Dark-editorial portfolio engineered in Next.js with a scroll-driven 3D bending magazine flipbook, custom GLSL WebGL seam transitions, liquid cursor lighting, and a responsive mobile sticky card stack.",
    details:
      "Built as a single-page editorial system: a WebGL hero shader, a scroll-driven 3D flipbook with real page-bend physics, GLSL seam transitions between sections, and a mobile sticky card stack that preserves the same project narrative on small screens.",
    stack: ["Next.js", "Three.js", "GSAP", "WebGL / GLSL", "Tailwind CSS"],
    repo: "https://github.com/Bharat431?tab=repositories",
    demo: null,
    status: "Live build",
    metric: { label: "ARCHITECTURE", value: "3D Book + Shader Seams" },
    visual: "portfolio",
  },
  {
    index: "04",
    title: "Clip Forge Studio & Voice AI Tools",
    category: "Media AI × Product",
    summary:
      "A studio for automated video repurposing, multi-language subtitle workflows, and voice-enabled interview coaching — one pipeline from raw footage to usable output.",
    details:
      "Python media processing with transcription and translation stages, plus voice AI interaction for interview practice. Built to make repetitive post-production feel like a single action.",
    stack: ["Python", "React", "Speech AI", "Transcription", "Automation"],
    repo: "https://github.com/Bharat431?tab=repositories",
    demo: null,
    status: "Product build",
    metric: { label: "Output", value: "Clips + captions" },
    visual: "clip",
  },
  {
    index: "05",
    title: "Predictive Maintenance of Industrial Equipment",
    category: "Applied ML × Full-Stack",
    summary:
      "Predictive maintenance models and the full-stack applications around them — from feature work and model comparison to a usable operator interface.",
    details:
      "Random Forest and XGBoost experiments for maintenance signals, paired with React / Python / SQLite / Firebase applications that expose results instead of leaving them in a notebook.",
    stack: ["Python", "Random Forest", "XGBoost", "React", "SQLite", "Firebase"],
    repo: "https://github.com/Bharat431?tab=repositories",
    demo: null,
    status: "Applied ML",
    metric: { label: "Models", value: "RF / XGBoost" },
    visual: "predictive",
  },
];

export const heroPartners = [
  { name: "LangGraph", glyph: "graph" },
  { name: "LangChain", glyph: "chain" },
  { name: "Pinecone", glyph: "cone" },
  { name: "n8n", glyph: "nodes" },
  { name: "FastAPI", glyph: "bolt" },
  { name: "React", glyph: "atom" },
  { name: "Docker", glyph: "container" },
  { name: "AWS", glyph: "cloud" },
] as const;

export type HeroPartnerGlyph = (typeof heroPartners)[number]["glyph"];

export type CapabilityIcon = "agents" | "product" | "backend" | "cloud";

export const capabilities: {
  index: string;
  title: string;
  copy: string;
  items: string[];
  icon: CapabilityIcon;
}[] = [
  {
    index: "01",
    title: "AI Systems & Agents",
    copy: "Autonomous workflows that retrieve, reason, and act with boundaries.",
    items: [
      "Multi-agent orchestration",
      "RAG & Pinecone retrieval",
      "Prompt / eval loops",
      "n8n workflow automation",
    ],
    icon: "agents",
  },
  {
    index: "02",
    title: "Product Engineering",
    copy: "Interfaces that make complex backend state legible to the operator.",
    items: [
      "React / Next.js / TypeScript",
      "Interaction & motion design",
      "Realtime pipeline UI",
      "Design systems",
    ],
    icon: "product",
  },
  {
    index: "03",
    title: "Backend & Data",
    copy: "Services, queues, and schemas built for work that cannot silently fail.",
    items: [
      "FastAPI / Flask / Node.js",
      "MySQL / SQLite",
      "Queue workers & webhooks",
      "REST API design",
    ],
    icon: "backend",
  },
  {
    index: "04",
    title: "Cloud & Delivery",
    copy: "Repeatable environments and delivery loops from local build to deploy.",
    items: ["Docker", "AWS", "Git / GitHub", "Observability"],
    icon: "cloud",
  },
];

export const techStack = [
  "Python",
  "FastAPI",
  "Flask",
  "React",
  "Next.js",
  "TypeScript",
  "Node.js",
  "LangGraph",
  "LangChain",
  "Pinecone",
  "n8n",
  "AI",
  "GenAI",
  "ML",
  "LLM",
  "Data Analysis",
  "Google Sheets",
  "MySQL",
  "SQLite",
  "Docker",
  "AWS",
  "Git / GitHub",
  "GSAP",
  "Three.js / GLSL",
] as const;

export const trajectory = [
  {
    marker: "FOUNDATION",
    title: "B.Tech — Information Technology / Computer Engineering",
    copy: "Computer engineering fundamentals: software systems, databases, networking, and the discipline of shipping coursework that actually runs.",
  },
  {
    marker: "BUILD",
    title: "AI & Automation Systems",
    copy: "Multi-agent graphs, retrieval pipelines, and workflow automations built around LangGraph, LangChain, Pinecone, and n8n.",
  },
  {
    marker: "SHIP",
    title: "Full-Stack Product Delivery",
    copy: "React interfaces over Python services, with SQLite / MySQL, queue workers, Docker environments, and webhook-driven operations.",
  },
  {
    marker: "NOW",
    title: "Open to AI & Full-Stack Engineering roles",
    copy: "Looking for a team where agentic systems, backend reliability, and product craft belong in the same conversation.",
  },
] as const;

export const marqueeWords = [
  "MULTI-AGENT",
  "RAG",
  "LANGGRAPH",
  "FULL-STACK",
  "AUTOMATION",
  "WORKFLOW",
  "PIXEL SHADERS",
  "SHIP IT",
] as const;
