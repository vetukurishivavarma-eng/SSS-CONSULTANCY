import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { getProject, statusLabel } from "@/lib/projects";

type P = { params: Promise<{ slug: string }> };
export const revalidate = 300;

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const p = await getProject((await params).slug).catch(() => undefined);
  return p ? { title: p.title, description: p.summary, alternates: { canonical: `/projects/${p.slug}` }, openGraph: { title: p.title, description: p.summary, images: p.images.slice(0, 1) } } : {};
}

export default async function ProjectPage({ params }: P) {
  const p = await getProject((await params).slug).catch(() => undefined);
  if (!p) notFound();
  return (
    <>
      <Header />
      <main id="main" className="mx-auto max-w-4xl px-5 py-16">
        <Link href="/#projects" className="text-sm muted hover:text-saffron">← All projects</Link>
        <span className="block mt-6 text-xs font-semibold">{statusLabel[p.status]}{p.year ? ` · ${p.year}` : ""}</span>
        <h1 className="text-4xl font-bold mt-2">{p.title}</h1>
        <p className="muted mt-1">Client: {p.client}</p>
        <p className="mt-6 text-lg">{p.summary}</p>
        {p.scope && <><h2 className="text-2xl font-semibold mt-10">Scope</h2><p className="mt-3 whitespace-pre-line muted">{p.scope}</p></>}
        <div className="grid gap-4 sm:grid-cols-2 mt-10">
          {p.images.map((src, i) => (
            <div key={src} className="relative aspect-[4/3] rounded-xl overflow-hidden"><Image src={src} alt={`${p.title} photo ${i + 1}`} fill sizes="(min-width:640px) 50vw, 100vw" className="object-cover" /></div>
          ))}
        </div>
      </main>
      <Footer />
    </>
  );
}
