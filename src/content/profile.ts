// Single source for page copy, JSON-LD, sitemap and (later) the RAG corpus. Copy: PRD §Konten per section.

// Public origin. NEXT_PUBLIC_SITE_URL overrides it (e.g. a custom domain); otherwise production builds use the
// Vercel address and local dev uses localhost. Baked in at build time, so redeploy after changing the variable.
const defaultSiteUrl = process.env.NODE_ENV === "production" ? "https://pbsatr.vercel.app" : "http://localhost:3000";
export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || defaultSiteUrl).replace(/\/$/, "");

export const siteTitle = "Prihastomo Budi Satrio - Software Engineering Portofolio Website";

export const profile = {
  name: "Prihastomo Budi Satrio",
  alternateName: "PBS",
  jobTitle: "AI Engineer & Software Engineer",
  roleLine: "AI Engineer & Software Engineer, Yogyakarta",
  description:
    "AI and software engineer in Yogyakarta building RAG chatbots that cite their sources, from Figma to production. Ask my CV, see the work, get in touch.",
  email: "prihastomobudis@gmail.com",
  location: { city: "Yogyakarta", country: "ID", label: "Yogyakarta, Indonesia" },
  alumniOf: "Universitas Gadjah Mada",
  knowsAbout: ["Retrieval-augmented generation", "LLM applications", "BGE-M3", "pgvector", "Next.js", "UI/UX design"],
  // TODO(PBS): final LinkedIn / GitHub URLs. Empty = link hidden.
  linkedin: "",
  github: "",
  // TODO(PBS): add the PDF to public/ and set the path. Empty = "Download CV" goes to /cv.
  cvPdf: "",
  photo: {
    src: "/media/photo-prihastomo.jpg",
    alt: "Prihastomo Budi Satrio smiling at the camera, wearing glasses and a grey UGM shirt",
  },
  updated: "2026-11-14",
};

export const cvHref = profile.cvPdf || "/cv";

export const nav = [
  { label: "About", href: "/#about" },
  { label: "Stack", href: "/#stack" },
  { label: "Ask", href: "/#ask" },
  { label: "Play", href: "/#play" },
  { label: "Work", href: "/#work" },
  { label: "Contact", href: "/#contact" },
];

// Hero keychain (Intro): every charm leads somewhere. These links are also the keyboard and no-WebGL way in.
// `node` is the charm's name in public/models/pbs-keychain.glb (Charm_<node>_Pivot); order = left to right.
export const keychain = {
  hint: "Drag to swing",
  alt: "3D keychain with five charms: a UGM resin charm, a photo of Prihastomo, a Software Engineering strap, a keypad with Ctrl, C and V, and a Spotify charm",
  charms: [
    { node: "Blue", label: "Experience", href: "/#experience" },
    { node: "Photo", label: "About me", href: "/#about" },
    { node: "Strap", label: "Work", href: "/#work" },
    { node: "Macropad", label: "Stack", href: "/#stack" },
    { node: "Spotify", label: "On repeat", href: "" }, // TODO(PBS): Spotify track URL; the charm only swings until set
  ],
};

export const statement = {
  text: "I build AI that shows its sources & interfaces people trust",
  lines: ["I BUILD AI", "THAT SHOWS", "ITS SOURCES", "*(", "& INTERFACES", "PEOPLE TRUST"],
  labels: [
    "RAG, end to end",
    "Gemini · pgvector · BGE-M3",
    "Yogyakarta, Indonesia",
    "From Figma to production",
    "Software Engineering, UGM",
  ],
};

export const about = {
  photoTag: "The real one, not the avatar",
  lead: "I’m Prihastomo, a software engineering student at Vocational School UGM who builds AI products from the first Figma frame to the deployed app.",
  body: "Most of my recent work is retrieval-augmented generation: chatbots that answer from real documents and show their sources. I led the software team behind Antistun, presented at PIMNAS 39, and built the RAG pipeline for the IKU Diktisaintek chatbot. I also design, from GDGOC visuals to a first-place poster at TEDI 2025, and I assist the Software Design lab.",
  facts: [
    { term: "Based in", value: "Yogyakarta, Indonesia" },
    { term: "Studying", value: "Software Engineering Technology, UGM" },
    { term: "Focus", value: "RAG, LLM apps, full-stack web" },
    { term: "Also", value: "UI/UX design, Blender 3D" },
    { term: "Open to", value: "AI engineer and software engineer roles" },
  ],
};

export const contact = {
  ask: "Looking for an AI or software engineer? Let’s talk.",
  title: "SAY HELLO",
  footerLeft: "Prihastomo Budi Satrio, 2026",
  footerRight: "Built with Next.js, Three.js and GSAP",
  form: {
    title: "Or write it here",
    description: `Tell me what you are hiring for or building. The message goes straight to ${profile.email}, and I answer from there.`,
    name: { label: "Your name", placeholder: "Ayu from Acme", error: "Add your name so I know who is writing." },
    email: { label: "Your email", placeholder: "ayu@company.com", error: "Enter an email like name@company.com." },
    topic: {
      label: "What is it about?",
      options: ["Full-time role", "Internship", "Freelance project", "Collaboration", "Just saying hi"],
    },
    message: {
      label: "Message",
      placeholder:
        "Hi Prihastomo, we are building a RAG assistant for our support team and would like to talk about an AI engineer role…",
      error: "Write a little more, at least 10 characters.",
    },
    note: "All three fields are required. Your email is only used to reply.",
    submit: "Send message",
    sending: "Sending…",
    sent: "Message sent. I will reply to your email soon.",
    failed: `The message did not go through. Try again, or email ${profile.email}.`,
    limited: `Too many messages from this connection. Try again later, or email ${profile.email}.`,
    notLive: `The form is not connected yet. Email ${profile.email} instead.`,
  },
};
