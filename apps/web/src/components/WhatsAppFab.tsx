import { whatsappLink } from "@/content/settings";
import { WhatsAppGlyph } from "./Icon";

export function WhatsAppFab({ label }: { label: string }) {
  return (
    <a href={whatsappLink()} target="_blank" rel="noopener" aria-label={label}
      className="fixed bottom-5 right-5 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg transition hover:scale-105">
      <WhatsAppGlyph className="h-7 w-7" />
    </a>
  );
}
