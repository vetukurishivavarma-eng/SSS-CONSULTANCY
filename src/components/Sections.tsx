import { WhatsAppButton } from "./WhatsAppButton";
import Link from "next/link";
import Image from "next/image";
import { Reveal } from "./Reveal";
import { ContactForm } from "./ContactForm";
import { site } from "@/lib/site";
import { statusLabel } from "@/lib/projects";
import type { Project } from "@/db/schema";

const H2 = ({ eyebrow, title }: { eyebrow: string; title: string }) => (
  <div className="mb-10">
    <p className="text-saffron font-semibold text-sm uppercase tracking-widest">{eyebrow}</p>
    <h2 className="text-3xl sm:text-4xl font-bold mt-2">{title}</h2>
  </div>
);

export function Hero() {
  return (
    <section className="relative overflow-hidden">
      <svg aria-hidden className="absolute inset-0 w-full h-full opacity-[0.03]">
        <defs><pattern id="tr" width="48" height="48" patternUnits="userSpaceOnUse"><path d="M0 12h48M0 36h48M12 0v48M36 0v48" stroke="currentColor" strokeWidth="2" /></pattern></defs>
        <rect width="100%" height="100%" fill="url(#tr)" />
      </svg>
      <div className="relative mx-auto max-w-6xl px-5 py-24 sm:py-32">
        <p className="inline-block rounded-full border border-[var(--line)] px-3 py-1 text-xs font-medium muted">Visakhapatnam · MSME (Udyam) registered</p>
        <h1 className="mt-6 text-4xl sm:text-6xl font-bold max-w-3xl leading-[1.05]">
          Railway &amp; infrastructure engineering, <span className="text-saffron">delivered end to end</span>
        </h1>
        <p className="mt-6 max-w-2xl text-lg muted">From PM Gati Shakti and Railway approvals to private sidings, track, OHE and signalling: one accountable team from first drawing to commissioning.</p>
        <div className="mt-10 flex flex-wrap gap-3">
          <a href="#contact" className="btn btn-primary">Request a quote</a>
          <a href="#projects" className="btn btn-ghost">View projects</a>
        </div>
      </div>
    </section>
  );
}

const services = [
  ["Approvals & liaison", "PM Gati Shakti cargo terminal and Railway approvals, documentation and follow-through with zonal and divisional offices."],
  ["Private railway sidings", "Feasibility, layout and end-to-end delivery of private sidings and freight terminals."],
  ["Track design & P-way", "Alignment, yard layouts, turnouts and permanent-way design to Railway standards."],
  ["OHE", "Overhead equipment design and coordination for electrified lines and sidings."],
  ["Signalling", "Signalling and interlocking design interfaces and coordination with Railway S&T."],
  ["Project management consultancy", "Planning, contractor coordination, quality and progress control through commissioning."],
];

export function Services() {
  return (
    <section id="services" className="mx-auto max-w-6xl px-5 py-20 scroll-mt-16">
      <H2 eyebrow="Services" title="What we do" />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {services.map(([t, d], i) => (
          <Reveal key={t} delay={i * 0.04}>
            <article className="card p-6 h-full">
              <span className="block h-1 w-10 bg-saffron rounded mb-4" />
              <h3 className="text-xl font-semibold">{t}</h3>
              <p className="mt-2 muted">{d}</p>
            </article>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

const Icon = ({ d }: { d: string }) => (
  <svg aria-hidden viewBox="0 0 24 24" className="w-7 h-7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
);
const steps = [
  ["Approvals", "Statutory and Railway clearances secured.", "M9 12l2 2 4-4M5 4h14v16H5z"],
  ["Design", "Track, OHE and signalling drawings.", "M3 21l6-6M14 4l6 6-9 9H5v-6z"],
  ["Supply", "Materials sourced to specification.", "M3 7h13v10H3zM16 10h4l1 3v4h-5"],
  ["Execution", "Site works managed to schedule.", "M2 20h20M6 20V10l6-6 6 6v10"],
  ["Commissioning", "Inspection, testing and handover.", "M5 13l4 4L19 7"],
];

export function Process() {
  return (
    <section id="process" className="bg-navy text-paper py-20 scroll-mt-16">
      <div className="mx-auto max-w-6xl px-5">
        <p className="text-saffron font-semibold text-sm uppercase tracking-widest">Process</p>
        <h2 className="text-3xl sm:text-4xl font-bold mt-2 mb-10">One team, five stages</h2>
        <ol className="grid gap-6 sm:grid-cols-5">
          {steps.map(([t, d, p], i) => (
            <li key={t}>
              <div className="text-saffron"><Icon d={p} /></div>
              <p className="mt-3 text-xs text-paper/70">0{i + 1}</p>
              <h3 className="font-semibold text-lg">{t}</h3>
              <p className="text-sm text-paper/80 mt-1">{d}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function Projects({ items }: { items: Project[] }) {
  return (
    <section id="projects" className="mx-auto max-w-6xl px-5 py-20 scroll-mt-16">
      <H2 eyebrow="Projects" title="Selected work" />
      {items.length === 0 ? <p className="muted">Project case studies coming soon.</p> : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((p) => (
            <Link key={p.id} href={`/projects/${p.slug}`} className="card overflow-hidden group">
              <div className="aspect-[16/10] bg-[var(--line)] relative">
                {p.images[0] && <Image src={p.images[0]} alt="" fill sizes="(min-width:1024px) 33vw, 100vw" className="object-cover" />}
              </div>
              <div className="p-5">
                <span className="text-xs font-semibold rounded-full px-2 py-0.5 border border-[var(--line)]">{statusLabel[p.status]}</span>
                <h3 className="mt-3 text-lg font-semibold group-hover:text-saffron">{p.title}</h3>
                <p className="text-sm muted">{p.client}{p.year ? ` · ${p.year}` : ""}</p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}

export function About() {
  return (
    <section id="about" className="mx-auto max-w-6xl px-5 py-20 scroll-mt-16 grid gap-10 lg:grid-cols-2">
      <div>
        <H2 eyebrow="About" title="Built on railway logistics experience" />
        <p className="muted text-lg">{site.name} is a Visakhapatnam-based engineering consultancy focused on railway and infrastructure projects. Our promoters bring hands-on experience in railway logistics and freight operations, so we design for how sidings and terminals actually run.</p>
      </div>
      <div className="card p-6 self-start">
        <div className="flex items-center gap-3">
          <span aria-hidden className="grid place-items-center w-12 h-12 rounded-full bg-saffron text-navy font-bold">✓</span>
          <div><p className="font-semibold">MSME (Udyam) registered</p><p className="text-sm muted">Private limited company</p></div>
        </div>
        <ul className="mt-6 space-y-2 text-sm muted">
          <li>Railway and PM Gati Shakti approvals</li>
          <li>Private sidings and freight terminals</li>
          <li>Design, supply, execution and commissioning</li>
        </ul>
      </div>
    </section>
  );
}

export function Contact() {
  const a = site.address;
  return (
    <section id="contact" className="mx-auto max-w-6xl px-5 py-20 scroll-mt-16 grid gap-10 lg:grid-cols-[1fr_1.3fr]">
      <div>
        <H2 eyebrow="Contact" title="Request a quote" />
        <address className="not-italic muted space-y-1">
          <p className="font-semibold text-[var(--fg)]">{site.name}</p>
          <p>{a.street}</p>
          <p>{a.city} {a.postal}, {a.region}</p>
          {site.phone && <p><a href={`tel:${site.phone.replace(/\s/g, "")}`} className="underline">{site.phone}</a></p>}
          {site.email && <p><a href={`mailto:${site.email}`} className="underline">{site.email}</a></p>}
        </address>
        <div className="mt-6"><WhatsAppButton /></div>
      </div>
      <ContactForm />
    </section>
  );
}
