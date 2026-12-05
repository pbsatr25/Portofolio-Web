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
  photos?: { src: string; alt: string; caption: string }[]; // e.g. "/experience/antistun/pimnas.jpg", ≤ 200 KB each
  caseStudy?: string; // a project slug from work.ts
};

export const experience: {
  title: string;
  description: string;
  cta: string;
  dialog: Record<"did" | "stack" | "caseStudy" | "ask", string>;
  years: { year: number; items: ExperienceItem[] }[];
} = {
  title: "Experience",
  description: "Three folders, one per year. Hover a file to lift it, open it for the details and photos.",
  cta: "Download the full CV",
  dialog: { did: "What I did", stack: "Stack", caseStudy: "Read the case study", ask: "Ask my CV about it" },
  years: [
    {
      year: 2026,
      items: [
        {
          id: "antistun",
          when: "Jan – Nov",
          role: "Head of Software",
          org: "PKM-KC UGM Antistun",
          summary:
            "A health assistant that answers from WHO and Kemenkes sources, checks its own replies, and falls back to a safe template when a check fails.",
          did: [
            "Led the software team behind the assistant.",
            "Built the RAG pipeline on Gemini with pgvector hybrid search in Supabase.",
            "Added safety layers: question classification, WHO and Kemenkes citations, a faithfulness check and a template fallback.",
            "Presented the project at PIMNAS 39.",
          ],
          stack: ["Next.js", "Tailwind CSS", "Supabase", "pgvector", "Gemini API"],
          caseStudy: "antistun",
        },
        {
          id: "shardfall",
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
          id: "rdk-1447h",
          when: "Jun",
          role: "UI/UX Designer",
          org: "RDK 1447H website",
          summary: "The official website of Ramadhan di Kampus UGM 1447H: talks, study sessions and social programmes.",
          did: [
            "Designed the page structure and the user flow for finding talk schedules and events.",
            "Kept the interface in line with the RDK 1447H visual identity.",
          ],
        },
        {
          id: "pionir-2026",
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
          id: "iku-chatbot",
          when: "Aug – Dec",
          role: "AI Engineer & Frontend",
          org: "Chatbot IKU Diktisaintek",
          summary:
            "A RAG chatbot that answers questions about the IKU Diktisaintek Berdampak programme from its own documents.",
          did: [
            "Designed the front end.",
            "Built the RAG pipeline end to end: document chunking, BGE-M3 embeddings, ChromaDB indexing and context retrieval.",
          ],
          stack: ["BGE-M3", "ChromaDB", "RAG pipeline", "Python"],
          caseStudy: "iku-chatbot",
        },
        {
          id: "lab-assistant",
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
          id: "berbagi-bites",
          when: "Oct – now",
          role: "UI/UX, Website",
          org: "Berbagi Bites Jogja",
          summary: "A food rescue movement in Yogyakarta that brings surplus food to people who need it.",
          did: [
            "Redesigned the existing website and designed new pages.",
            "Mapped the user flow and navigation so the platform is easier to use.",
          ],
        },
        {
          id: "gdgoc",
          when: "Nov – Jun 2026",
          role: "UI/UX Designer",
          org: "Google Developer Groups on Campus",
          summary: "The Google developer community at UGM, where teams build products across roles.",
          did: ["Worked as the team's Hipster: user experience, wireframes, interface prototypes and visual style."],
        },
      ],
    },
    {
      year: 2024,
      items: [
        {
          id: "komatik",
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
          id: "ugm",
          when: "Aug",
          role: "Started Software Engineering",
          org: "Universitas Gadjah Mada",
          summary: "Software Engineering Technology (D4 TRPL) at the Vocational School, UGM.",
        },
      ],
    },
  ],
};
