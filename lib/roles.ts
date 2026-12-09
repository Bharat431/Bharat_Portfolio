export type Role = "recruiter" | "developer" | "client";

export type RoleOption = {
  id: Role;
  label: string;
  kicker: string;
  cardCopy: string;
  bullets: readonly string[];
  focusLabel: string;
  focusSections: readonly string[];
};

export type RoleView = "engineering" | "client";

export function getRoleView(role: Role | null | undefined): RoleView {
  return role === "client" ? "client" : "engineering";
}

export const roleViewContent = {
  engineering: {
    navAvailability: "OPEN TO WORK",
    heroRoleTop: "AI & FULL-STACK",
    heroRoleBottom: "ENGINEER",
    intro:
      "I turn manual operations into AI agents, automations, and full-stack web apps — systems with explicit state, useful interfaces, and feedback loops that keep working after the demo.",
    primaryCta: { label: "VIEW WORK", href: "#work" },
    secondaryCta: {
      label: "DOWNLOAD RESUME",
      href: "/resume.pdf",
      download: "Bharat-More-Resume.pdf",
    },
    statusPill: "AVAILABLE / NOW",
    statusCode: "TRUST001",
    statusHeading: ["Looking for the next", "hard problem."],
    statusCopy:
      "AI engineering, agent infrastructure, or full-stack product roles where systems thinking matters as much as the stack.",
    statusFocus: ["Multi-agent systems", "Workflow automation", "Full-stack products"],
    statusLinkLabel: "START A CONVERSATION",
    statusLinkHref: "https://www.linkedin.com/in/bharat-more22",
    statusAvailability: "Open to AI & Full-Stack roles",
    capabilitiesDescription:
      "I work across the boundary between model behaviour and product behaviour — the interface, the service, the queue, and the context that connects them.",
    contactEyebrow: "CONTACT / OPEN CHANNEL",
    contactTitle: ["Have a hard problem?", "Let's make it ", "intelligent."],
    contactCopy:
      "I'm open to AI engineering and full-stack roles, and to conversations about agentic systems that need to survive contact with real operations.",
    contactPrimaryCta: "Connect on LinkedIn",
    contactSecondaryCta: "Explore GitHub",
    contactAvailability: "Open to AI & Full-Stack roles",
    workAside: "5 SYSTEMS / AI + FULL-STACK",
  },
  client: {
    navAvailability: "AVAILABLE FOR FREELANCE",
    heroRoleTop: "FREELANCE FULL-STACK",
    heroRoleBottom: "& AI ENGINEER",
    intro:
      "I help founders, businesses, and creators launch custom web applications, interactive portfolios, and AI-powered workflow automations — built with the same craft and engineering standards behind this site.",
    primaryCta: { label: "START A PROJECT", href: "#contact" },
    secondaryCta: { label: "SEE MY WORK", href: "#work" },
    statusPill: "AVAILABLE FOR FREELANCE",
    statusCode: "PROJECTS",
    statusHeading: ["Ready to build your", "next product."],
    statusCopy:
      "I'm a freelancer helping founders, businesses, and individuals turn ideas into production web apps, custom portfolios, and automated workflows.",
    statusFocus: ["Custom websites & portfolios", "Full-stack web apps & MVPs", "AI agents & automation"],
    statusLinkLabel: "START A PROJECT",
    statusLinkHref: "#contact",
    statusAvailability: "Available for freelance projects",
    capabilitiesDescription:
      "From the interface to the backend and automation layer, I build practical systems that look sharp, run reliably, and fit the way your business actually works.",
    contactEyebrow: "CONTACT / START A PROJECT",
    contactTitle: ["Have a product in mind?", "Let's build it ", "right."],
    contactCopy:
      "Want a portfolio like this, a custom website, or an AI-powered web application? Let's discuss your project and map the simplest path to launch.",
    contactPrimaryCta: "Start a project",
    contactSecondaryCta: "See GitHub",
    contactAvailability: "Available for freelance projects",
    workAside: "5 SYSTEMS / WEB + AI BUILDS",
  },
} as const;

const engineeringOption = {
  kicker: "HIRING / BUILD VIEW",
  cardCopy:
    "Experience, AI + full-stack skills, B.Tech background, shipped systems, and the engineering depth behind each build.",
  bullets: ["B.Tech — IT / Computer Engineering", "AI + full-stack delivery", "Open to full-time roles"],
  focusLabel: "Engineering + role fit",
  focusSections: ["#trajectory", "#capabilities", "#contact"],
} as const;

export const roleOptions: RoleOption[] = [
  {
    id: "recruiter",
    label: "Recruiter",
    ...engineeringOption,
  },
  {
    id: "developer",
    label: "Developer",
    ...engineeringOption,
  },
  {
    id: "client",
    label: "Client",
    kicker: "FREELANCE VIEW",
    cardCopy:
      "Custom web apps, interactive portfolios, and AI workflow automation — with a clear process from idea to launch.",
    bullets: ["Custom websites & web apps", "AI agents & workflow automation", "Discovery → build → launch"],
    focusLabel: "Services + delivery",
    focusSections: ["#work", "#contact"],
  },
];

export const roleFocusSections: Record<Role, string[]> = Object.fromEntries(
  roleOptions.map((option) => [option.id, option.focusSections]),
) as Record<Role, string[]>;

export function getRoleOption(role: Role | null): RoleOption | null {
  if (!role) return null;
  return roleOptions.find((option) => option.id === role) ?? null;
}

export function isRole(value: unknown): value is Role {
  return value === "recruiter" || value === "developer" || value === "client";
}
