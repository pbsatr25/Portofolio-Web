// Experience files (home folders, the detail popup and /cv). Details come from the knowledge corpus
// (src/content/knowledge/prihastomo.md); keep both in step. Files go in public/experience/<id>/ and public/logos/.
export type ExperienceItem = {
  id: string; // stable: used as the /cv#<id> anchor
  when: string;
  role: string;
  org: string;
  logo?: string; // e.g. "/logos/ugm.svg" (square SVG/PNG/WebP); without one the badge shows the org's initials
  summary?: string;
  did?: string[];
  stack?: string[];
  photos?: { src: string; alt: string; w: number; h: number }[]; // e.g. "/experience/antistun/1.webp", ≤ 200 KB; w × h is the file's pixel size (sets the frame ratio)
  caseStudy?: string; // a project slug from work.ts
};

export const experience: {
  title: string;
  description: string;
  cta: string;
  dialog: Record<"did" | "stack" | "caseStudy" | "ask" | "drag", string>;
  years: { year: number; items: ExperienceItem[] }[];
} = {
  title: "Experience",
  description: "Three folders, one per year. Hover a file to lift it, open it for the details and photos.",
  cta: "Download the full CV",
  dialog: {
    did: "What I did",
    stack: "Stack",
    caseStudy: "Read the case study",
    ask: "Ask my CV about it",
    drag: "Drag the photos around",
  },
  years: [
    {
      year: 2026,
      items: [
        {
          id: "antistun",
          logo: "/logos/antistun.webp",
          photos: [
            {
              src: "/experience/antistun/1.webp",
              alt: "Portrait poster of Prihastomo as Head of Software of the Antistun team",
              w: 960,
              h: 1200,
            },
            {
              src: "/experience/antistun/2.webp",
              alt: "The Antistun team in batik, sitting on the Universitas Gadjah Mada sign",
              w: 920,
              h: 614,
            },
            {
              src: "/experience/antistun/3.webp",
              alt: "The Antistun team in batik and almamater jackets in front of a faculty sign",
              w: 1200,
              h: 676,
            },
          ],
          when: "Jan – Nov",
          role: "Head of Software & Multimedia",
          org: "PKM-KC UGM Antistun",
          summary:
            "A health assistant that answers from WHO and Kemenkes sources, checks its own replies, and falls back to a safe template when a check fails.",
          did: [
            "Led the software team and designed the architecture of the web app for pregnant mothers, connected to the Antistun screening device.",
            "Built the RAG pipeline on Gemini with pgvector hybrid search in Supabase.",
            "Added safety layers: question classification, WHO and Kemenkes citations, a faithfulness check and a template fallback.",
            "Led the multimedia work from March: a commercial video with motion graphics and 3D animation, and the Instagram feed.",
            "Presented the project at PIMNAS 39.",
          ],
          stack: ["Next.js", "Tailwind CSS", "Supabase", "pgvector", "Gemini API"],
          caseStudy: "antistun",
        },
        {
          id: "iku-chatbot",
          logo: "/logos/iku.webp",
          photos: [
            {
              src: "/experience/iku-chatbot/1.webp",
              alt: "The IKU chatbot team holding their posters and leaflets at an expo",
              w: 1200,
              h: 900,
            },
            {
              src: "/experience/iku-chatbot/2.webp",
              alt: "The IKU chatbot team with their posters at the expo",
              w: 1200,
              h: 900,
            },
          ],
          when: "Aug – Dec",
          role: "AI Engineer & Frontend",
          org: "Chatbot IKU Diktisaintek",
          summary:
            "A RAG chatbot that answers questions about the IKU Diktisaintek Berdampak programme from its own documents.",
          did: [
            "Designed the front end.",
            "Built the RAG pipeline end to end: document chunking, BGE-M3 embeddings, ChromaDB indexing and context retrieval.",
            "Tagged every document with the indicators it covers, filtered retrieval by them and detected out-of-scope questions.",
            "Built the chat endpoint that answers from the reference documents and the live figures of the Monev IKU dashboard.",
          ],
          stack: ["BGE-M3", "ChromaDB", "RAG pipeline", "Python"],
          caseStudy: "iku-chatbot",
        },
        {
          id: "shardfall",
          logo: "/logos/shardfall.webp",
          when: "Oct",
          role: "Developer & Project Manager",
          org: "Shardfall, Monad Blitz Jogja",
          summary:
            "A multiplayer battle royale in the browser, built by a team of three at the Monad Blitz Jogja 2026 hackathon.",
          did: [
            "Split the work and kept the team on track until the prototype was done within the hackathon.",
            "Built the flow where tickets wait in a smart-contract escrow, maps are verified by commit–reveal, and the winner is paid automatically.",
          ],
          stack: ["React", "Three.js", "wagmi", "Colyseus", "Solidity"],
          caseStudy: "shardfall",
        },
        {
          id: "lab-assistant",
          logo: "/logos/ugm-vokasi.webp",
          photos: [
            {
              src: "/experience/lab-assistant/1.webp",
              alt: "A Software Design class outdoors, students holding up their phones",
              w: 1200,
              h: 676,
            },
          ],
          when: "Aug – now",
          role: "Lab Assistant, Software Design",
          org: "Vocational School UGM",
          summary: "Lab assistant for Software Design in the Software Engineering Technology programme.",
          did: [
            "Guide students through software design concepts and how to apply them.",
            "Support lab assignments and case studies, and give technical feedback on students' designs.",
          ],
        },
        {
          id: "rdk-1447h",
          logo: "/logos/rdk.webp",
          photos: [
            {
              src: "/experience/rdk-1447h/1.webp",
              alt: "The RDK 1447H team at night holding laptops with signs that read: Kami berbuka pakai Figma",
              w: 1105,
              h: 1050,
            },
            {
              src: "/experience/rdk-1447h/2.webp",
              alt: "The RDK 1447H team sitting together in a mosque",
              w: 1200,
              h: 844,
            },
          ],
          when: "Jun",
          role: "UI/UX Designer",
          org: "RDK 1447H website",
          summary: "The official website of Ramadhan di Kampus UGM 1447H: talks, study sessions and social programmes.",
          did: [
            "Designed the page structure and the user flow for finding talk schedules and events.",
            "Designed the home, articles, study sessions, donations, calendar, gallery and prayer times pages, plus the sahur and iftar meal system.",
            "Kept the interface in line with the RDK 1447H visual identity.",
          ],
        },
        {
          id: "pionir-2026",
          logo: "/logos/permadani.webp",
          photos: [
            {
              src: "/experience/pionir-2026/1.webp",
              alt: "The PIONIR PERMADANI 2026 committee in red shirts in front of Grha Sabha Pramana",
              w: 1200,
              h: 800,
            },
            {
              src: "/experience/pionir-2026/2.webp",
              alt: "Poster introducing Prihastomo as Design subcoordinator of PIONIR PERMADANI 2026",
              w: 900,
              h: 1200,
            },
          ],
          when: "Mar – Oct",
          role: "Design subcoordinator",
          org: "PIONIR PERMADANI 2026",
          summary: "The campus orientation for new students of the Vocational School, UGM.",
          did: [
            "Led the design team of the Design, Decoration and Documentation division and split the design work.",
            "Wrote the visual identity guide and produced the main publicity assets.",
          ],
        },
      ],
    },
    {
      year: 2025,
      items: [
        {
          id: "sia-ugn",
          logo: "/logos/sia-ugn.webp",
          when: "Oct – Jun 2026",
          role: "Frontend Developer",
          org: "SIA UGN",
          summary:
            "The front ends of an academic information system and its admissions portal, built with a team on a shared API.",
          did: [
            "Built the admin side of the academic system: courses, students, lecturers, classes and schedule generation.",
            "Built profiles, study results and grades, QR attendance, chat and notifications for students and lecturers.",
            "Built course registration (KRS): filling and submission status for students, sessions, quotas, classes and approval for admins.",
            "On the admissions portal, built the manager dashboard with applicant charts and the Midtrans payment flow with status tracking and a countdown.",
          ],
          stack: ["Next.js", "TypeScript", "Tailwind CSS", "TanStack Query", "Midtrans", "Docker"],
        },
        {
          id: "berbagi-bites",
          logo: "/logos/bbj.webp",
          when: "Oct – now",
          role: "IT, UI/UX",
          org: "Berbagi Bites Jogja",
          summary: "A food rescue movement in Yogyakarta that brings surplus food to people who need it.",
          did: [
            "Redesigned the existing website and designed new pages.",
            "Mapped the user flow and navigation so the platform is easier to use.",
            "Designed the mobile app for its three roles, donor, volunteer and recipient: sign-in, pickup requests and tracking, field tasks, and clear status for every step.",
          ],
        },
        {
          id: "gdgoc",
          logo: "/logos/gdgoc.webp",
          photos: [
            {
              src: "/experience/gdgoc/1.webp",
              alt: "Hands holding GDGoC UGM ID cards, one marked Hipster",
              w: 1200,
              h: 900,
            },
            {
              src: "/experience/gdgoc/2.webp",
              alt: "Three GDGoC UGM members in white jackets on a campus lawn",
              w: 750,
              h: 1000,
            },
          ],
          when: "Nov – Jun 2026",
          role: "UI/UX Designer",
          org: "Google Developer Groups on Campus",
          summary: "The Google developer community at UGM, where teams build products across roles.",
          did: [
            "Worked as the team's Hipster: user experience, wireframes, interface prototypes and visual style.",
            "Designed NusaPlan, an AI trip planner: landing page, a planner chat that builds the itinerary, destination search with filters, destination details and the user dashboard.",
          ],
        },
        {
          id: "porsenigama",
          logo: "/logos/porseni.webp",
          photos: [
            {
              src: "/experience/porsenigama/1.webp",
              alt: "The Porsenigama committee posing on stage under blue lights at night",
              w: 1200,
              h: 800,
            },
            {
              src: "/experience/porsenigama/2.webp",
              alt: "The Porsenigama committee with flowers after the closing night",
              w: 1200,
              h: 800,
            },
          ],
          when: "2025 – now",
          role: "Design team",
          org: "Porsenigama UGM",
          summary: "The UGM sports and arts week, where faculties and schools compete.",
          did: [
            "Made sport-themed visual assets for publicity, including decorative elements on the official website.",
            "Designed the daily social media feed, combining graphics with photos from the documentation team.",
          ],
        },
        {
          id: "tech-enthusiast-day",
          logo: "/logos/ted.webp",
          photos: [
            {
              src: "/experience/tech-enthusiast-day/1.webp",
              alt: "The Tech Enthusiast Day 2025 team pointing at the camera",
              w: 1200,
              h: 800,
            },
            {
              src: "/experience/tech-enthusiast-day/2.webp",
              alt: "The Tech Enthusiast Day 2025 team cheering in front of the event backdrop",
              w: 1200,
              h: 800,
            },
          ],
          when: "Aug – Nov",
          role: "Design subcoordinator",
          org: "Tech Enthusiast Day 2025",
          summary: "A yearly technology and digital innovation event run by students of the Vocational School, UGM.",
          did: ["Coordinated the design team and made the visuals for the event's promotion and the day itself."],
        },
        {
          id: "pionir-2025",
          logo: "/logos/permadani.webp",
          photos: [
            {
              src: "/experience/pionir-2025/1.webp",
              alt: "The PIONIR PERMADANI 2025 committee in purple shirts in front of a puzzle backdrop",
              w: 1200,
              h: 800,
            },
          ],
          when: "Mar – Oct",
          role: "Design team",
          org: "PIONIR PERMADANI 2025",
          summary: "The campus orientation for new students of the Vocational School, UGM.",
          did: [
            "Designed the social media feed, the venue decorations and the graphics for live reports and the live stream.",
          ],
        },
      ],
    },
    {
      year: 2024,
      items: [
        {
          id: "komatik",
          logo: "/logos/komatik.webp",
          photos: [
            {
              src: "/experience/komatik/1.webp",
              alt: "KOMATIK 2026 poster of the Media & Info division heads, Prihastomo as vice head",
              w: 960,
              h: 1200,
            },
          ],
          when: "Nov – now",
          role: "Vice Head, Media & Info",
          org: "KOMATIK",
          summary: "KOMATIK UGM, the student community for IT interests, talent and competition prep.",
          did: [
            "Started as Media & Info staff and a member of the UXGAMA sub-community.",
            "Plan the community's visual content and keep its social media branding consistent.",
          ],
        },
        {
          id: "assets",
          logo: "/logos/assets.webp",
          photos: [
            {
              src: "/experience/assets/1.webp",
              alt: "The ASSETS Media & Creative team making hand hearts",
              w: 952,
              h: 596,
            },
            {
              src: "/experience/assets/2.webp",
              alt: "ASSETS poster of the Creative and Visual Branding team",
              w: 960,
              h: 1200,
            },
            {
              src: "/experience/assets/3.webp",
              alt: "ASSETS poster of the division heads, Prihastomo as vice head",
              w: 960,
              h: 1200,
            },
          ],
          when: "Sep – Sep 2025",
          role: "Vice Head, Media & Creative",
          org: "ASSETS UGM",
          summary: "ASSETS, the student association of Software Engineering Technology at the Vocational School, UGM.",
          did: [
            "Started as Media & Creative staff, designing and writing the Instagram feed.",
            "As vice head, coordinated the team that plans and produces the association's visual content.",
          ],
        },
        {
          id: "ugm",
          logo: "/logos/ugm.webp",
          photos: [
            {
              src: "/experience/ugm/1.webp",
              alt: "The Software Engineering Technology class on the steps of Grha Sabha Pramana, UGM",
              w: 793,
              h: 530,
            },
            {
              src: "/experience/ugm/2.webp",
              alt: "The Software Engineering Technology class on the steps of Grha Sabha Pramana",
              w: 793,
              h: 530,
            },
            {
              src: "/experience/ugm/3.webp",
              alt: "The Software Engineering Technology class posing on the steps of Grha Sabha Pramana",
              w: 793,
              h: 530,
            },
          ],
          when: "Aug",
          role: "Started Software Engineering",
          org: "Universitas Gadjah Mada",
          summary: "Software Engineering Technology (D4 TRPL) at the Vocational School, UGM.",
        },
      ],
    },
  ],
};
