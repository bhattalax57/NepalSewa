// Scans every prerendered HTML page in .next for unconfirmed contact details.
// Usage: node scripts/check-built-html.mjs   (after `next build`)
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
const FORBIDDEN = [/digitalnepalsewa@gmail\.com/i, /mailto:/i, /google\.com\/maps/i, /maps\.app\.goo\.gl/i, /9:00\s*AM/i, /Sunday.{0,3}Friday/i, /आइतबार.{0,3}शुक्रबार/, /Wi-?Fi/i, /parking/i, /Bus Park/i, /Taxis? available/i];
const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const pages = walk(".next/server/app").filter((f) => f.endsWith(".html"));
let bad = 0;
for (const p of pages) { const t = readFileSync(p, "utf8"); for (const re of FORBIDDEN) if (re.test(t)) { console.log(`FAIL ${p}: ${re}`); bad++; } }
console.log(`${pages.length} HTML pages scanned, ${bad} problems`);
process.exit(bad ? 1 : 0);
