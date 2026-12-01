import type { MetadataRoute } from "next";
import { site } from "@/lib/site";
import { listProjects } from "@/lib/projects";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const projects = await listProjects();
  return [
    { url: site.url, changeFrequency: "monthly", priority: 1 },
    ...projects.map((p) => ({ url: `${site.url}/projects/${p.slug}`, lastModified: p.createdAt, priority: 0.7 })),
  ];
}
