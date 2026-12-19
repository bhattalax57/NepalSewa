import { siteSettings } from "@/content/settings";

/**
 * Official logo, used unmodified (no recolouring, cropping or redrawing).
 * Source: /nepal sewa.PNG on the existing site (288×280 JPEG). Replace
 * public/brand/logo.jpg with the owner's original high-resolution file when supplied.
 */
export function Logo({ size = 48, showSlogan = false }: { size?: number; showSlogan?: boolean }) {
  return (
    <span className="flex items-center gap-3">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/logo.jpg" alt={siteSettings.shortName} width={size} height={Math.round((size * 280) / 288)} className="rounded-md bg-white object-contain" />
      <span className="leading-tight">
        <span className="block font-display text-base font-semibold text-navy-800 sm:text-lg">{siteSettings.shortName}</span>
        {showSlogan && <span lang="ne" className="block text-xs text-magenta-600">{siteSettings.logoSlogan}</span>}
      </span>
    </span>
  );
}
