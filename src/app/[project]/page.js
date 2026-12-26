import { notFound } from "next/navigation";
import { PROJECTS, getProjectBySlug } from "@/data/projects";
import ProjectDetailView from "@/components/ProjectDetailView";

export function generateStaticParams() {
  return PROJECTS.map((p) => ({ project: p.id }));
}

export async function generateMetadata({ params }) {
  const { project: slug } = await params;
  const project = getProjectBySlug(slug);
  if (!project) {
    return { title: "Project Not Found — Rahul Jha" };
  }
  return {
    title: `${project.title} — Rahul Jha`,
    description: project.summary,
  };
}

export default async function ProjectDetailPage({ params }) {
  const { project: slug } = await params;
  const project = getProjectBySlug(slug);
  if (!project) {
    notFound();
  }
  return <ProjectDetailView project={project} />;
}
