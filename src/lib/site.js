function resolveSiteUrl() {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.VERCEL_PROJECT_PRODUCTION_URL ||
    process.env.VERCEL_URL ||
    "https://rahul-portfolio.vercel.app";
  const normalized = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  return normalized.replace(/\/+$/, "");
}

export const SITE_URL = resolveSiteUrl();
export const SITE_NAME = "Rahul Jha";
export const SITE_TITLE = "Rahul Jha";
export const SITE_DESCRIPTION =
  "Portfolio of Rahul Jha, a Full-Stack Developer & Designer building web applications, interactive experiences, and AI-powered products with React, Next.js, TypeScript, Node.js, and GSAP.";
export const OG_IMAGE = "/og-image.png";

export const AUTHOR = {
  name: "Rahul Jha",
  alternateName: ["rahul3rj", "rahul_3rj"],
  jobTitle: "Full-Stack Developer",
  email: "rahul9rj@gmail.com",
  xHandle: "@rahul_3rj",
  github: "https://github.com/rahul3rj",
  linkedin: "https://www.linkedin.com/in/rahul-jha-049945257/",
  x: "https://x.com/rahul_3rj",
};

export const KEYWORDS = [
  "Rahul Jha",
  "Rahul Jha Portfolio",
  "Rahul Jha Developer",
  "rahul3rj",
  "rahul_3rj",
  "Full-Stack Developer",
  "Frontend Developer",
  "React Developer",
  "Next.js Developer",
  "TypeScript",
  "Node.js",
  "AI Engineering",
  "Web Design",
  "Creative Developer",
  "GSAP",
  "Project OS",
  "GeoRadar",
  "Silkroad",
  "Xplode",
  "Funda",
];

export const SKILLS_LIST = [
  "React",
  "Next.js",
  "TypeScript",
  "JavaScript",
  "HTML & CSS",
  "Tailwind CSS",
  "GSAP",
  "Motion",
  "Node.js",
  "Express.js",
  "WebSockets",
  "MongoDB",
  "PostgreSQL",
  "Prisma",
  "Supabase",
  "Rust",
  "AI Engineering",
  "UI/UX Design",
];
