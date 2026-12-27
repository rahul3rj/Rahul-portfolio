import ResumeView from "@/components/ResumeView";
import { AUTHOR, OG_IMAGE, SITE_NAME, SITE_URL } from "@/lib/site";

const RESUME_TITLE = `Resume — ${SITE_NAME}`;
const RESUME_DESCRIPTION =
  "View and download Rahul Jha's single-page Full-Stack Developer resume covering React, Next.js, TypeScript, Node.js, databases, desktop apps, and AI engineering projects.";

export const metadata = {
  title: "Resume",
  description: RESUME_DESCRIPTION,
  alternates: {
    canonical: "/resume",
  },
  openGraph: {
    type: "profile",
    url: `${SITE_URL}/resume`,
    siteName: SITE_NAME,
    title: RESUME_TITLE,
    description: RESUME_DESCRIPTION,
    images: [
      {
        url: OG_IMAGE,
        width: 1200,
        height: 630,
        alt: RESUME_TITLE,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: RESUME_TITLE,
    description: RESUME_DESCRIPTION,
    creator: AUTHOR.xHandle,
    images: [OG_IMAGE],
  },
};

export default function ResumePage() {
  return <ResumeView />;
}
