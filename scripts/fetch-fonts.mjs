/**
 * One-off: download the Google Fonts used by the design system as local woff2
 * files, so the app does not depend on fonts.googleapis.com at runtime.
 *
 * The production CSP is `font-src 'self'`, which silently blocked the CDN
 * @import — the whole type system fell back to system fonts. Self-hosting makes
 * the CSS honest and removes a third-party dependency from the login screen.
 *
 * Inter and Space Grotesk are variable fonts: Google returns the same file for
 * every requested weight, so those collapse into one `font-weight: 400 700`
 * face per subset. DM Mono is static and keeps one face per weight.
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const OUT = "src/assets/fonts";
const CSS_OUT = "src/design/fonts.css";

/**
 * Subsets worth shipping. Latin covers the English exam content, cyrillic the
 * Russian interface, latin-ext the accented names inside reading passages.
 * Greek and Vietnamese would double the payload for glyphs that never appear.
 */
const SUBSETS = new Set(["latin", "latin-ext", "cyrillic"]);

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

const FAMILIES = [
  { family: "Inter", weights: [400, 500, 600, 700], slug: "inter" },
  { family: "Space Grotesk", weights: [400, 500, 600, 700], slug: "space-grotesk" },
  // Space Grotesk has no Cyrillic subset at all, so the display stack needed a
  // real fallback rather than an OS guess. Manrope is a geometric sans in the
  // same register, is variable, and covers cyrillic.
  { family: "Manrope", weights: [400, 500, 600, 700], slug: "manrope" },
  { family: "DM Mono", weights: [400, 500], slug: "dm-mono" },
];

/** `/* subset *\/ @font-face { … }` blocks, in the order Google emits them. */
function parse(css) {
  const out = [];
  const re = /\/\*\s*([a-z0-9-]+)\s*\*\/\s*@font-face\s*\{([^}]+)\}/g;

  for (const match of css.matchAll(re)) {
    const [, subset, body] = match;
    const weight = Number(/font-weight:\s*(\d+)/.exec(body)?.[1]);
    const range = /unicode-range:\s*([^;]+);/.exec(body)?.[1]?.trim();
    const src = /url\((https:[^)]+\.woff2)\)/.exec(body)?.[1];

    if (weight && range && src && SUBSETS.has(subset)) {
      out.push({ subset, weight, range, src });
    }
  }

  return out;
}

const sha = (buffer) => crypto.createHash("sha1").update(buffer).digest("hex");

fs.mkdirSync(OUT, { recursive: true });

const faces = [];

for (const { family, weights, slug } of FAMILIES) {
  const query = family.replace(/ /g, "+");
  const url = `https://fonts.googleapis.com/css2?family=${query}:wght@${weights.join(
    ";"
  )}&display=swap`;

  const response = await fetch(url, { headers: { "User-Agent": UA } });

  if (!response.ok) throw new Error(`${family}: ${response.status}`);

  const parsed = parse(await response.text());

  if (parsed.length === 0) throw new Error(`${family}: no @font-face parsed`);

  /** subset -> weight -> downloaded bytes */
  const bySubset = new Map();

  for (const face of parsed) {
    if (!bySubset.has(face.subset)) bySubset.set(face.subset, new Map());

    const font = await fetch(face.src, { headers: { "User-Agent": UA } });

    if (!font.ok) throw new Error(`${family} ${face.subset}: ${font.status}`);

    const bytes = Buffer.from(await font.arrayBuffer());

    bySubset.get(face.subset).set(face.weight, { bytes, range: face.range });
  }

  for (const [subset, entries] of bySubset) {
    const weightsInSubset = [...entries.keys()].sort((a, b) => a - b);
    const hashes = new Set([...entries.values()].map((entry) => sha(entry.bytes)));
    const variable = hashes.size === 1;

    // One file per (subset, weight) when static, one per subset when variable.
    const groups = variable
      ? [[weightsInSubset, [...entries.values()][0]]]
      : weightsInSubset.map((weight) => [[weight], entries.get(weight)]);

    for (const [groupWeights, entry] of groups) {
      const [min, max] = [groupWeights[0], groupWeights[groupWeights.length - 1]];
      const suffix = variable ? `${min}-${max}` : `${min}`;
      const file = `${slug}-${subset}-${suffix}.woff2`;
      const target = path.join(OUT, file);

      if (!fs.existsSync(target)) fs.writeFileSync(target, entry.bytes);

      faces.push({
        family,
        subset,
        weight: variable ? `${min} ${max}` : `${min}`,
        range: entry.range,
        file,
      });
    }
  }

  console.log(`${family}: ${bySubset.size} subsets`);
}

const header = `/* ------------------------------------------------------------
   FONTS

   Self-hosted woff2, generated once from Google Fonts by
   scripts/fetch-fonts.mjs. Do not edit by hand — see
   docs/design-system.md. The production CSP is \`font-src 'self'\`, so a
   CDN @import would be blocked and the app would silently fall back to
   system fonts.
   ------------------------------------------------------------ */

`;

const rules = faces
  .map(
    ({ family, weight, range, file }) => `@font-face {
  font-family: "${family}";
  font-style: normal;
  font-weight: ${weight};
  font-display: swap;
  src: url("../assets/fonts/${file}") format("woff2");
  unicode-range: ${range};
}`
  )
  .join("\n\n");

fs.writeFileSync(CSS_OUT, header + rules + "\n");

console.log(`\n${faces.length} faces -> ${CSS_OUT}`);
