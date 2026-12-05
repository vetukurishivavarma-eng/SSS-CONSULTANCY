import { site } from "@/lib/site";
import { WhatsAppFloat } from "./WhatsAppButton";

export function Footer() {
  return (
    <footer className="border-t border-[var(--line)] py-8 text-sm muted">
      <div className="mx-auto max-w-6xl px-5 flex flex-col sm:flex-row justify-between gap-2">
        <p>© {new Date().getFullYear()} {site.name}</p>
        <p>{site.address.city}, {site.address.region}</p>
      </div>
      <WhatsAppFloat />
    </footer>
  );
}
