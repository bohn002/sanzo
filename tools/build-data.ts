// Build skills/wada-palette/data/combinations.json from the MIT-licensed
// mattdesl/dictionary-of-colour-combinations dataset, pinned to a commit.
//
//   bun tools/build-data.ts            # fetch (cached in .cache/) and build
import { mkdir } from "node:fs/promises";
import { colorTraits, comboTraits } from "../skills/wada-palette/scripts/traits.ts";

export const SOURCE_REPO = "mattdesl/dictionary-of-colour-combinations";
export const SOURCE_COMMIT = "c142bd0bc8049ea48db4da5eb397981f047e8ef4";
const SOURCE_URL = `https://raw.githubusercontent.com/${SOURCE_REPO}/${SOURCE_COMMIT}/colors.json`;
const CACHE = ".cache/mattdesl-colors.json";
const OUT = "skills/wada-palette/data/combinations.json";

interface SourceColor {
  name: string;
  combinations: number[];
  swatch: number;
  cmyk: [number, number, number, number];
  lab: [number, number, number];
  rgb: [number, number, number];
  hex: string;
}

export async function loadSource(): Promise<SourceColor[]> {
  const cached = Bun.file(CACHE);
  if (await cached.exists()) return cached.json();
  const res = await fetch(SOURCE_URL);
  if (!res.ok) throw new Error(`Fetch failed ${res.status}: ${SOURCE_URL}`);
  const text = await res.text();
  await mkdir(".cache", { recursive: true });
  await Bun.write(CACHE, text);
  return JSON.parse(text);
}

/**
 * Known errors in the source, each checked against dblodorn/sanzo-wada.
 * Hex is left alone: CMYK above 100% clips to 100% in the ICC conversion.
 */
const CORRECTIONS: Record<string, Partial<SourceColor>> = {
  "Dull Violet Black": { cmyk: [95, 100, 38, 50] }, // source has M=106%, impossible
};

const slugify = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export function expectedSize(id: number) {
  return id <= 120 ? 2 : id <= 240 ? 3 : 4;
}

export async function build() {
  const src = await loadSource();
  const colors = src.map((raw, i) => ({ ...raw, ...CORRECTIONS[raw.name.trim()] })).map((c, i) => ({
    index: i,
    name: c.name.trim(),
    slug: slugify(c.name),
    chapter: c.swatch + 1, // book's six swatch chapters, 1-based
    cmyk: c.cmyk,
    hex: c.hex.toLowerCase(),
    ...colorTraits(c.hex),
    combinations: [...c.combinations].sort((a, b) => a - b),
  }));

  const members = new Map<number, number[]>();
  for (const c of colors)
    for (const id of c.combinations) members.set(id, [...(members.get(id) ?? []), c.index]);

  const combinations = [...members.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([id, idx]) => ({
      id,
      size: idx.length,
      colors: idx,
      hexes: idx.map((i) => colors[i].hex),
      names: idx.map((i) => colors[i].name),
      traits: comboTraits(idx.map((i) => colors[i].hex)),
    }));

  const problems: string[] = [];
  if (colors.length !== 159) problems.push(`expected 159 colors, got ${colors.length}`);
  if (combinations.length !== 348) problems.push(`expected 348 combinations, got ${combinations.length}`);
  for (const c of combinations)
    if (c.size !== expectedSize(c.id))
      problems.push(`combination ${c.id} has ${c.size} colors, expected ${expectedSize(c.id)}`);
  if (problems.length) throw new Error("Dataset check failed:\n" + problems.join("\n"));

  const data = {
    about:
      "Sanzo Wada, A Dictionary of Color Combinations. Hex is the SWOP v2 -> sRGB conversion " +
      "from the source dataset; CMYK is the book's printed value. OKLCH and traits are computed here.",
    source: { repo: SOURCE_REPO, commit: SOURCE_COMMIT, license: "MIT" },
    colors,
    combinations,
  };
  await Bun.write(OUT, JSON.stringify(data, null, 1) + "\n");
  return data;
}

if (import.meta.main) {
  const d = await build();
  console.log(`Wrote ${OUT}: ${d.colors.length} colors, ${d.combinations.length} combinations`);
}
