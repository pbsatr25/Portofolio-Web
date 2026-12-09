// Case study bodies follow PRD §Kerangka case study. Sections without real material yet stay out
// of the page instead of being invented. TODO(PBS): numbers, links, screenshots per project.

export type Project = {
  slug: string;
  name: string;
  year: number;
  role: string;
  org: string; // institution or event, shown next to its badge
  logo?: string; // e.g. "/logos/ugm.svg" (square SVG/PNG/WebP); without one the badge shows the org's initials
  summary: string;
  stack: string[];
  seoTitle: string;
  seoDescription: string;
  imageAlt: string; // describes the showcase (video label / image alt)
  award?: string;
  scope?: string[]; // what I built, one line per part; listed on /work/<slug>
  // Showcase in the card, files in public/work/<slug>/: MP4 (H.264, muted, ≤ 3 MB) and a poster (JPG/WebP ≤ 120 KB).
  video?: string; // e.g. "/work/antistun/showcase.mp4"
  poster?: string; // e.g. "/work/antistun/poster.jpg"; shown alone when there is no video
  live?: string; // public URL of the running product
  repo?: string; // public source repository
};

export const work = {
  title: "Work",
  cta: "Read the case study",
};

// Ordered newest first: the first project is the open card at the front of the stack. Add a project by adding an
// entry; the home page, /work/<slug>, /cv and the sitemap all read this list. Keep a slug once published (it is the URL).
export const projects: Project[] = [
  {
    slug: "antistun",
    logo: "/logos/antistun.webp",
    name: "Antistun",
    year: 2026,
    role: "Head of Software, PKM-KC UGM",
    org: "PKM-KC UGM",
    summary:
      "A health assistant that answers from WHO and Kemenkes sources, checks its own replies, and falls back to a safe template. Presented at PIMNAS 39.",
    stack: ["Next.js", "Tailwind CSS", "Supabase", "pgvector", "Gemini API"],
    seoTitle: "Antistun: a RAG health assistant",
    seoDescription:
      "How I led the software team behind Antistun, a Gemini + pgvector assistant that cites WHO and Kemenkes sources. Presented at PIMNAS 39.",
    imageAlt: "Antistun product video: screening, QR onboarding and the mobile app for mothers",
    video: "/work/antistun/showcase.mp4",
    poster: "/work/antistun/poster.webp",
    award: "PIMNAS 39",
    live: "https://website-antistun.vercel.app/",
  },
  {
    slug: "shardfall",
    logo: "/logos/shardfall.webp",
    name: "Shardfall",
    year: 2026,
    role: "Developer & PM, Monad Blitz Jogja 2026",
    org: "Monad Blitz Jogja 2026",
    summary:
      "A multiplayer battle royale in the browser. Tickets wait in escrow, maps are verified by commit–reveal, and the contract pays the winner.",
    stack: ["React", "Three.js", "wagmi", "Colyseus", "Solidity"],
    seoTitle: "Shardfall: browser battle royale on Monad",
    seoDescription:
      "A multiplayer browser battle royale with escrowed tickets and commit–reveal maps, built with React, Three.js and Solidity at Monad Blitz Jogja 2026.",
    imageAlt: "Shardfall gameplay video: players loot chests and fight while the safe zone shrinks",
    video: "/work/shardfall/showcase.mp4",
    poster: "/work/shardfall/poster.webp",
    live: "https://shardfall-5o8f.vercel.app/",
  },
  {
    slug: "rdk-1447h",
    logo: "/logos/rdk.webp",
    name: "RDK 1447H Website",
    year: 2026,
    role: "UI/UX Designer, RDK UGM 1447H",
    org: "Ramadhan di Kampus UGM",
    summary:
      "The official website of Ramadhan di Kampus UGM 1447H. I designed how visitors find talks and events, and every page from articles to prayer times and the sahur and iftar meal system.",
    stack: ["UI design", "UX design", "User flow", "Information architecture"],
    seoTitle: "RDK UGM 1447H website: UI/UX design",
    seoDescription:
      "UI/UX design for the Ramadhan di Kampus UGM 1447H website: page structure, a user flow for talks and events, and pages from articles to prayer times.",
    imageAlt: "RDK 1447H website home page on a laptop, with the Ramadan day count and the next prayer countdown",
    poster: "/work/rdk-1447h/poster.webp",
    scope: [
      "Page structure and the user flow for finding talk schedules and events.",
      "Pages: home, articles, study sessions, donations, calendar, gallery and prayer times, plus the sahur and iftar meal system.",
      "An interface in line with the RDK 1447H visual identity.",
    ],
  },
  {
    slug: "iku-chatbot",
    logo: "/logos/iku.webp",
    name: "IKU Chatbot",
    year: 2025,
    role: "AI Engineer & Frontend, Diktisaintek Berdampak",
    org: "Diktisaintek Berdampak",
    summary:
      "Answers questions about the IKU Diktisaintek Berdampak programme from its own documents, from chunking to retrieval.",
    stack: ["BGE-M3", "ChromaDB", "RAG pipeline", "Python"],
    seoTitle: "IKU Diktisaintek Chatbot: RAG with BGE-M3",
    seoDescription:
      "Building the retrieval pipeline for the IKU Diktisaintek Berdampak chatbot, from chunking to BGE-M3 embeddings and ChromaDB search.",
    imageAlt: "IKU Assistant product video: an answer with its formula, worked result and cited pages",
    video: "/work/iku-chatbot/showcase.mp4",
    poster: "/work/iku-chatbot/poster.webp",
    live: "https://kampus.varguard.id/",
  },
  {
    slug: "nusaplan",
    logo: "/logos/gdgoc.webp",
    name: "NusaPlan",
    year: 2025,
    role: "UI/UX Designer (Hipster), GDGoC UGM",
    org: "GDGoC UGM",
    summary:
      "An AI trip planner built by a GDGoC UGM team. As the team's Hipster I designed it end to end: a planner chat that builds the itinerary, destination search and the user dashboard.",
    stack: ["UX design", "Wireframes", "Prototyping", "UI design"],
    seoTitle: "NusaPlan: UI/UX for an AI trip planner",
    seoDescription:
      "UI/UX design for NusaPlan, an AI trip planner from GDGoC UGM: a planner chat that builds the itinerary, destination search, details and dashboard.",
    imageAlt: "NusaPlan landing page on a laptop: one prompt box to describe a trip and mood chips to pick from",
    poster: "/work/nusaplan/poster.webp",
    scope: [
      "User experience, wireframes, interface prototypes and the visual style of the app.",
      "Landing page.",
      "AI planner chat that builds the itinerary.",
      "Destination search with filters, and destination details.",
      "User dashboard.",
    ],
  },
  {
    slug: "berbagi-bites",
    logo: "/logos/bbj.webp",
    name: "Berbagi Bites Jogja",
    year: 2025,
    role: "IT, UI/UX, Berbagi Bites Jogja",
    org: "Berbagi Bites Jogja",
    summary:
      "A food rescue movement in Yogyakarta that brings surplus food to people who need it. I redesigned its website and designed its mobile app for donors, volunteers and recipients.",
    stack: ["UI design", "UX design", "User flow", "Mobile app design"],
    seoTitle: "Berbagi Bites Jogja: food rescue website and app UI/UX",
    seoDescription:
      "UI/UX for Berbagi Bites Jogja, a food rescue movement: a website redesign and a mobile app for donors, volunteers and recipients.",
    imageAlt: "Berbagi Bites Jogja admin sign-in page on a laptop",
    poster: "/work/berbagi-bites/poster.webp",
    scope: [
      "Website: a redesign of the existing pages and new pages.",
      "User flow and navigation so the platform is easier to use.",
      "Mobile app with three roles chosen at onboarding, donor, volunteer and recipient: sign-in, pickup requests and tracking for donors, field tasks for volunteers, and a clear status for every step.",
    ],
  },
  {
    slug: "sia-ugn",
    logo: "/logos/sia-ugn.webp",
    name: "SIA UGN",
    year: 2025,
    role: "Frontend Developer, SIA UGN",
    org: "SIA UGN",
    summary:
      "The front ends of the academic information system of Universitas Global Nusantara and its admissions portal: course registration, QR attendance, grades and Midtrans payments, built with a team on a shared API.",
    stack: ["Next.js", "TypeScript", "Tailwind CSS", "TanStack Query", "Midtrans", "Docker"],
    seoTitle: "SIA UGN: academic system and admissions portal",
    seoDescription:
      "Front ends for the Universitas Global Nusantara academic system and admissions portal: course registration, QR attendance, grades and Midtrans payments.",
    imageAlt: "SIA UGN admissions portal video: Midtrans payment and the admin's registration form settings",
    video: "/work/sia-ugn/showcase.mp4",
    poster: "/work/sia-ugn/poster.webp",
    scope: [
      "Academic system, admin: courses, students, lecturers and classes, and schedule generation.",
      "Academic system, students and lecturers: profiles, study results and grades, QR attendance, chat and notifications.",
      "Course registration (KRS): filling in and tracking a submission for students; sessions, quotas, classes and approval or rejection for admins.",
      "Admissions portal: a manager dashboard with applicant charts and applicant management, announcements, and Midtrans payment with status tracking and a countdown.",
    ],
  },
];

export const getProject = (slug: string) => projects.find((p) => p.slug === slug);
