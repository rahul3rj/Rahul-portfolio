import PageLoader from "@/components/PageLoader";
import HeroAboutTransition from "@/sections/HeroAboutTransition";
import Projects from "@/sections/Projects";
import Gallery from "@/sections/Gallery";
import Skills from "@/sections/Skills";
import Connect from "@/sections/Connect";
import Footer from "@/sections/Footer";
import SectionScrollbar from "@/components/SectionScrollbar";
import { PROJECTS } from "@/data/projects";
import {
  AUTHOR,
  OG_IMAGE,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_TITLE,
  SITE_URL,
  SKILLS_LIST,
} from "@/lib/site";

export default function Home() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Person",
        "@id": `${SITE_URL}/#person`,
        name: AUTHOR.name,
        alternateName: AUTHOR.alternateName,
        url: SITE_URL,
        image: `${SITE_URL}${OG_IMAGE}`,
        email: `mailto:${AUTHOR.email}`,
        jobTitle: AUTHOR.jobTitle,
        description: SITE_DESCRIPTION,
        knowsAbout: SKILLS_LIST,
        sameAs: [AUTHOR.github, AUTHOR.linkedin, AUTHOR.x],
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: SITE_URL,
        name: SITE_NAME,
        description: SITE_DESCRIPTION,
        publisher: { "@id": `${SITE_URL}/#person` },
        inLanguage: "en-US",
      },
      {
        "@type": "ProfilePage",
        "@id": `${SITE_URL}/#profilepage`,
        url: SITE_URL,
        name: SITE_TITLE,
        isPartOf: { "@id": `${SITE_URL}/#website` },
        mainEntity: { "@id": `${SITE_URL}/#person` },
        hasPart: PROJECTS.map((project) => ({
          "@type": "SoftwareApplication",
          name: project.title,
          url: `${SITE_URL}/${project.id}`,
          description: project.summary,
        })),
      },
    ],
  };

  return (
    <main className="flex-1 bg-black">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <PageLoader />
      <HeroAboutTransition />
      <Projects />
      <Gallery />
      <Skills />
      <Connect />
      <Footer />
      <SectionScrollbar />
    </main>
  );
}
