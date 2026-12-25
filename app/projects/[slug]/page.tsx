import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProjectDetail from "@/components/projects/ProjectDetail";
import {
  getAdjacentProjects,
  getProjectBySlug,
  getVisibleProjects,
} from "@/lib/projects/getProject";
import { isTodo } from "@/lib/todo";

interface ProjectPageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return getVisibleProjects().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: ProjectPageProps): Promise<Metadata> {
  const { slug } = await params;
  const project = getProjectBySlug(slug);
  if (!project) return {};

  return {
    title: `${project.title} — Mohit Fegade`,
    description: project.blurb,
    openGraph: {
      title: `${project.title} — Mohit Fegade`,
      description: project.blurb,
      images: [{ url: project.coverSrc, width: 1280, height: 663, alt: project.title }],
    },
  };
}

export default async function ProjectPage({ params }: ProjectPageProps) {
  const { slug } = await params;
  const project = getProjectBySlug(slug);
  if (!project) notFound();

  const { prev, next } = getAdjacentProjects(project.slug);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    name: project.title,
    description: project.blurb,
    image: project.coverSrc,
    ...(project.links.live && !isTodo(project.links.live)
      ? { url: project.links.live }
      : {}),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ProjectDetail project={project} prevProject={prev} nextProject={next} />
    </>
  );
}
