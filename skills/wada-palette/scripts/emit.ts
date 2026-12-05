// Output formats impeccable understands: CSS custom properties, DESIGN.md
// frontmatter colors, and .impeccable/design.json colorMeta.
import type { RoleResult } from "./roles.ts";

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const provenance = (r: RoleResult) => `Wada #${r.combination}: ${r.names.join(", ")}`;

export function toText(r: RoleResult): string {
  const out = [
    `${provenance(r)}`,
    `mode ${r.mode}, strategy ${r.strategy}, ${r.ok ? "all required checks pass" : "SOME CHECKS FAIL"}`,
    "",
    "role            hex      oklch                       from                     note",
  ];
  for (const x of r.roles) {
    const from = x.adjusted ? `${x.source.name} (Δ${x.deltaE.toFixed(3)})` : x.source.name;
    out.push(`${x.role.padEnd(15)} ${x.hex}  ${x.oklch.padEnd(27)} ${from.padEnd(24)} ${x.note}`);
  }
  out.push("", "contrast checks");
  for (const c of r.checks)
    out.push(`  ${c.pass ? "pass" : c.kind === "advisory" ? "note" : "FAIL"}  ${c.pair.padEnd(32)} ${c.ratio.toFixed(2).padStart(5)} (min ${c.min})`);
  return out.join("\n");
}

export function toCss(r: RoleResult, prefix = "color"): string {
  const lines = [`/* ${provenance(r)} | ${r.mode} | ${r.strategy} */`, `:root {`];
  for (const x of r.roles) lines.push(`  --${prefix}-${x.role}: ${x.hex}; /* ${x.oklch} */`);
  lines.push("}");
  return lines.join("\n");
}

/** YAML for DESIGN.md frontmatter `colors:` plus the pin line for the prose. */
export function toDesignMd(r: RoleResult): string {
  const lines = ["colors:"];
  for (const x of r.roles) lines.push(`  ${x.role}: "${x.hex}"`);
  lines.push(
    "",
    "# Add under ## Colors in DESIGN.md (and as a brand commitment in PRODUCT.md):",
    `# Palette pinned: Sanzo Wada, A Dictionary of Color Combinations, #${r.combination} (${r.names.join(", ")}).`,
    "# Tints are derived in OKLCH from these colors; keep new colors inside this combination.",
  );
  return lines.join("\n");
}

/** Entries for .impeccable/design.json `colorMeta`, keyed by token name. */
export function toColorMeta(r: RoleResult): Record<string, unknown> {
  const meta: Record<string, unknown> = {};
  for (const x of r.roles)
    meta[x.role] = {
      displayName: x.adjusted ? `${x.source.name} (tint)` : x.source.name,
      canonical: x.oklch,
      roleHint: x.note,
      source: { wadaCombination: r.combination, wadaColor: x.source.name, wadaHex: x.source.hex, slug: slug(x.source.name) },
    };
  return meta;
}
