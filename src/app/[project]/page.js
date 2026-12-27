import { notFound } from "next/navigation";
import { PROJECTS, getProjectBySlug } from "@/data/projects";
import ProjectDetailView from "@/components/ProjectDetailView";
import { AUTHOR, SITE_NAME, SITE_URL } from "@/lib/site";

export function generateStaticParams() {
  return PROJECTS.map((p) => ({ project: p.id }));
}

export async function generateMetadata({ params }) {
  const { project: slug } = await params;
  const project = getProjectBySlug(slug);
  if (!project) {
    return {
      title: "Project Not Found",
      robots: { index: false, follow: false },
    };
  }

  const pageTitle = `${project.title} — ${SITE_NAME}`;
  const keywords = [
    project.title,
    `${project.title} ${AUTHOR.name}`,
    AUTHOR.name,
    ...project.stack.split(",").map((s) => s.trim()),
    ...project.tools.split(",").map((s) => s.trim()),
  ];

  return {
    title: project.title,
    description: project.quote,
    keywords,
    alternates: {
      canonical: `/${project.id}`,
    },
    openGraph: {
      type: "article",
      url: `${SITE_URL}/${project.id}`,
      siteName: SITE_NAME,
      title: pageTitle,
      description: project.quote,
      images: [
        {
          url: project.image,
          width: project.imageWidth,
          height: project.imageHeight,
          alt: `${project.title} project preview`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: pageTitle,
      description: project.quote,
      creator: AUTHOR.xHandle,
      images: [project.image],
    },
  };
}

export default async function ProjectDetailPage({ params }) {
  const { project: slug } = await params;
  const project = getProjectBySlug(slug);
  if (!project) {
    notFound();
  }

  const sameAs = [
    project.links.live,
    project.links.github,
    project.links.linkedin,
  ].filter(Boolean);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SoftwareApplication",
        name: project.title,
        description: project.quote,
        url: `${SITE_URL}/${project.id}`,
        image: `${SITE_URL}${project.image}`,
        author: {
          "@type": "Person",
          "@id": `${SITE_URL}/#person`,
          name: AUTHOR.name,
          url: SITE_URL,
        },
        datePublished: project.year,
        applicationCategory: "WebApplication",
        operatingSystem: project.platform,
        codeRepository: project.links.github,
        sameAs,
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Home",
            item: SITE_URL,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "Projects",
            item: `${SITE_URL}/#projects`,
          },
          {
            "@type": "ListItem",
            position: 3,
            name: project.title,
            item: `${SITE_URL}/${project.id}`,
          },
        ],
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <ProjectDetailView project={project} />
    </>
  );
}
