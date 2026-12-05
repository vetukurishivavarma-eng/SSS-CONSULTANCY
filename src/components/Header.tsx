import Image from "next/image";
import Link from "next/link";

const links = [["Services", "#services"], ["Process", "#process"], ["Projects", "#projects"], ["About", "#about"], ["Contact", "#contact"]];

export function Header() {
  return (
    <header className="sticky top-0 z-40 backdrop-blur border-b border-[var(--line)] bg-[color-mix(in_srgb,var(--bg)_85%,transparent)]">
      <nav aria-label="Main" className="mx-auto max-w-6xl flex items-center justify-between px-5 h-16">
        <Link href="/" className="flex items-center gap-2.5 font-[family-name:var(--font-heading)] font-bold text-lg">
          <Image src="/logo.png" alt="SSS logo" width={40} height={40} priority className="rounded-full" />
          SSS <span className="hidden sm:inline font-normal text-sm muted">Consultancy</span>
        </Link>
        <ul className="hidden md:flex gap-6 text-sm">
          {links.map(([l, h]) => <li key={h}><a href={`/${h}`} className="hover:text-saffron">{l}</a></li>)}
        </ul>
        <a href="/#contact" className="btn btn-primary text-sm !py-2">Request a quote</a>
      </nav>
    </header>
  );
}
