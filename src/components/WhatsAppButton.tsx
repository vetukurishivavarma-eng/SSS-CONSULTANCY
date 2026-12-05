import { site, whatsappUrl } from "@/lib/site";

const Glyph = ({ className = "" }: { className?: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="currentColor">
    <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.9 11.9 0 0 0 4.6 4c1.7.7 2.3.8 3.2.7.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.2-.2-.4-.3Z" />
  </svg>
);

/** Inline "Enquire on WhatsApp" button. */
export function WhatsAppButton() {
  if (!site.phone) return null;
  return (
    <a href={whatsappUrl()} target="_blank" rel="noopener noreferrer" className="btn text-white bg-[#1F7A4D] hover:bg-[#186440]">
      <Glyph className="w-5 h-5" /> Enquire on WhatsApp
    </a>
  );
}

/** Floating round WhatsApp button, bottom-right on public pages. */
export function WhatsAppFloat() {
  if (!site.phone) return null;
  return (
    <a href={whatsappUrl()} target="_blank" rel="noopener noreferrer" aria-label="Enquire on WhatsApp"
      className="fixed bottom-5 right-5 z-50 grid place-items-center w-14 h-14 rounded-full text-white bg-[#1F7A4D] shadow-lg hover:scale-105 transition-transform">
      <Glyph className="w-7 h-7" />
    </a>
  );
}
