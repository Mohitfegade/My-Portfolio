import type { AboutData } from "@/types/about";

export const aboutData: AboutData = {
  eyebrow: "ABOUT",
  statement: "Curious mind. Builder at heart. Always creating.",
  highlightedPhrases: ["Builder", "creating"],
  bio: [
    "I'm Mohit — a Computer Science student, developer, and someone who loves turning random ideas into things that actually work. I build full-stack products, experiment with emerging technologies, and enjoy solving problems that matter beyond the screen.",
    "From building marketplaces to exploring AI-powered solutions, I'm driven by curiosity, creativity, and the thrill of making something from nothing.",
    "I'm here to keep building, keep learning, collaborate with ambitious minds, and create things worth remembering.",
  ],
  portrait: {
    src: "/portrait.png",
    alt: "Illustrated portrait of Mohit",
    caption: "MOHIT . FULL-STACK DEVELOPER",
  },
  credentials: [
    {
      id: "google-student-ambassador",
      name: "Google Student Ambassador",
      organization: "Google",
      oneLiner: "TODO",
      year: "TODO",
      link: "TODO",
      emblem: "orbit",
    },
    {
      id: "gdg-pune",
      name: "GDG Pune",
      organization: "Member",
      oneLiner: "TODO",
      year: "TODO",
      link: "TODO",
      emblem: "nodes",
    },
    {
      id: "postman-student-expert",
      name: "Postman Student Expert",
      organization: "Postman",
      oneLiner: "TODO",
      year: "TODO",
      link: "TODO",
      emblem: "signal",
    },
  ],
  location: {
    city: "Pune",
    country: "India",
    timezone: "Asia/Kolkata",
    label: "Based in Pune, India",
  },
  status: {
    text: "Open to internships",
    ctaLabel: "Let's talk",
    ctaHref: "#footer",
  },
  currentlyBuilding: {
    label: "CURRENTLY BUILDING",
    value: "TODO",
  },
  beyondCode: {
    label: "BEYOND CODE",
    value: "TODO",
    chips: ["TODO", "TODO", "TODO"],
  },
  stats: {
    yearOfStudy: 2,
    projectsLabel: "PROJECTS BUILT",
    communitiesLabel: "COMMUNITIES",
    yearLabel: "YEAR B.TECH CS",
  },
};

export default aboutData;
