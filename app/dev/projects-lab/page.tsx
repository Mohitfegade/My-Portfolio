import { notFound } from "next/navigation";
import { getAllCoverMetas, getVisibleProjects } from "@/lib/projects/getProject";
import ProjectsLabClient from "./ProjectsLabClient";

export default function ProjectsLabPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }
  const projects = getVisibleProjects();
  const coverMetas = getAllCoverMetas();
  return <ProjectsLabClient projects={projects} coverMetas={coverMetas} />;
}
