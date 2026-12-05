// Awards & certificates (home, below Work). Facts follow the knowledge corpus (src/content/knowledge/prihastomo.md,
// §6); keep both in step. Newest first. Certificate files go in public/awards/ (or link to the issuer's page).
export type AwardKind = "competition" | "hackathon" | "course" | "certification";

export type Award = {
  year: number;
  title: string;
  issuer: string;
  kind: AwardKind;
  href?: string; // "View certificate": a file in public/awards/ or the issuer's verification page
  // the one shown large next to the list
  featured?: { badge: string; text: string; image?: string; imageAlt?: string };
};

export const awardsSection = {
  title: "Awards & certificates",
  description: "Competitions, hackathons, courses and certifications, newest first.",
  all: "All",
  filter: "Show",
  view: "View certificate",
  kinds: { competition: "Competitions", hackathon: "Hackathons", course: "Courses", certification: "Certifications" },
  tag: { competition: "Competition", hackathon: "Hackathon", course: "Course", certification: "Certification" },
};

export const awards: Award[] = [
  {
    year: 2026,
    title: "National finalist, PIMNAS 39",
    issuer: "Kemdiktisaintek · PKM-KC, Antistun",
    kind: "competition",
  },
  { year: 2026, title: "Shardfall, hackathon build", issuer: "Monad Blitz Jogja 2026", kind: "hackathon" },
  {
    year: 2025,
    title: "First place, poster design",
    issuer: "TEDI Games and Electronic Sports 2025",
    kind: "competition",
    featured: { badge: "1st place", text: "First place in the event's poster design competition." },
  },
  { year: 2025, title: "eGolek, UX entry", issuer: "FIND IT! UGM 2025", kind: "competition" },
  { year: 2025, title: "Juara GCP, cloud and AI", issuer: "Google Cloud", kind: "course" },
  { year: 2024, title: "Graphic design bootcamp", issuer: "MySkill.id", kind: "course" },
  { year: 2023, title: "OSN Informatics, district level", issuer: "Olimpiade Sains Nasional", kind: "competition" },
];
