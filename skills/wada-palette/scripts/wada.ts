#!/usr/bin/env bun
// wada: find, inspect, and apply Sanzo Wada color combinations.
// Run `bun wada.ts help` for usage.
import { parseArgs } from "node:util";
import { contrast, deltaE, formatOklch, hexToOklch, hexToRgb, rgbToHex } from "./color.ts";
import { assignRoles, type Mode, type Strategy, type WadaColor } from "./roles.ts";
import { toColorMeta, toCss, toDesignMd, toText } from "./emit.ts";
import { contactSheet } from "./sheet.ts";
import type { ComboTraits } from "./traits.ts";

export interface Combo { id: number; size: number; colors: number[]; hexes: string[]; names: string[]; traits: ComboTraits }
export interface Data { colors: WadaColor[]; combinations: Combo[] }

const DATA_PATH = new URL("../data/combinations.json", import.meta.url);
export const loadData = async (): Promise<Data> => Bun.file(DATA_PATH).json();

const HELP = `wada: Sanzo Wada's Dictionary of Color Combinations, for UI work

Commands
  search   [filters]            list combinations matching traits
  show     <id>                 colors, OKLCH, and pairwise contrast for one combination
  roles    <id> [--mode light|dark] [--strategy restrained|committed|full|drenched]
           [--format text|css|design-md|json|meta] [--prefix color] [--no-semantic]
  nearest  <hex> [<hex>...] [--limit 3]   closest Wada colors and their combinations
  color    <name>               combinations that use a named color
  sheet    [<id>...] [filters] [--out file.html] [--mode light|dark]   HTML contact sheet

Search filters (all optional, combine freely)
  --size 2,3,4          --temp warm|cool|mixed      --key light|mid|dark
  --sat muted|moderate|vivid       --has red,teal (hue families that must appear)
  --without pink        --aa (has a 4.5:1 pair)     --contrast 3 (min best pair)
  --color "sienna"      --limit 20                  --json
Hue families: neutral red orange yellow green teal blue violet pink`;

function list(v: unknown): string[] {
  return typeof v === "string" && v ? v.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean) : [];
}

export function search(data: Data, f: Record<string, any>): Combo[] {
  const sizes = list(f.size).map(Number);
  const has = list(f.has), without = list(f.without);
  const name = typeof f.color === "string" ? f.color.toLowerCase() : "";
  return data.combinations.filter((c) => {
    const t = c.traits;
    if (sizes.length && !sizes.includes(c.size)) return false;
    if (f.temp && t.temperature !== f.temp) return false;
    if (f.key && t.key !== f.key) return false;
    if (f.sat && t.saturation !== f.sat) return false;
    if (has.some((h) => !t.families.includes(h as any))) return false;
    if (without.some((h) => t.families.includes(h as any))) return false;
    if (f.aa && !t.passesAA) return false;
    if (f.contrast && t.bestContrast.ratio < Number(f.contrast)) return false;
    if (name && !c.names.some((n) => n.toLowerCase().includes(name))) return false;
    return true;
  });
}

function swatch(hex: string) {
  const [r, g, b] = hexToRgb(hex);
  return process.stdout.isTTY && !process.env.NO_COLOR ? `\x1b[48;2;${r};${g};${b}m    \x1b[0m` : "";
}

function line(c: Combo) {
  const t = c.traits;
  const sw = c.hexes.map(swatch).join("");
  return `#${String(c.id).padEnd(4)} ${sw}${sw ? " " : ""}${c.names.join(" + ")}\n      ${c.hexes.join(" ")} | ${t.temperature}, ${t.key}, ${t.saturation} | ${t.families.join("/")} | best ${t.bestContrast.ratio}:1`;
}

export async function main(argv: string[]) {
  const [cmd, ...rest] = argv;
  const { values: f, positionals: pos } = parseArgs({
    args: rest,
    allowPositionals: true,
    options: {
      size: { type: "string" }, temp: { type: "string" }, key: { type: "string" },
      sat: { type: "string" }, has: { type: "string" }, without: { type: "string" },
      aa: { type: "boolean" }, contrast: { type: "string" }, color: { type: "string" },
      limit: { type: "string" }, json: { type: "boolean" },
      mode: { type: "string" }, strategy: { type: "string" }, format: { type: "string" },
      prefix: { type: "string" }, "no-semantic": { type: "boolean" }, out: { type: "string" },
    },
  });
  const data = await loadData();
  const getCombo = (v?: string) => {
    const id = Number(String(v ?? "").replace(/^#/, ""));
    const c = data.combinations.find((x) => x.id === id);
    if (!c) throw new Error(`No combination ${v}. Ids run 1-348.`);
    return c;
  };
  const limit = Number(f.limit ?? 20);

  switch (cmd) {
    case "search": {
      const found = search(data, f);
      if (f.json) return console.log(JSON.stringify(found.slice(0, limit), null, 1));
      console.log(`${found.length} match${found.length === 1 ? "" : "es"}${found.length > limit ? `, showing ${limit}` : ""}\n`);
      for (const c of found.slice(0, limit)) console.log(line(c));
      return;
    }
    case "show": {
      const c = getCombo(pos[0]);
      if (f.json) return console.log(JSON.stringify(c, null, 1));
      console.log(line(c), "\n");
      c.colors.forEach((i) => {
        const col = data.colors[i];
        console.log(`${swatch(col.hex)} ${col.name.padEnd(26)} ${col.hex}  ${formatOklch(col.oklch).padEnd(26)} cmyk ${col.cmyk.join("/")}  ${col.family}`);
      });
      console.log("\ncontrast");
      for (let i = 0; i < c.hexes.length; i++)
        for (let j = i + 1; j < c.hexes.length; j++) {
          const r = contrast(c.hexes[i], c.hexes[j]);
          const grade = r >= 7 ? "AAA" : r >= 4.5 ? "AA" : r >= 3 ? "AA large/UI" : "decorative only";
          console.log(`  ${c.names[i]} / ${c.names[j]}: ${r.toFixed(2)} ${grade}`);
        }
      return;
    }
    case "roles": {
      const c = getCombo(pos[0]);
      const r = assignRoles(c, data.colors, {
        mode: (f.mode as Mode) ?? "light",
        strategy: f.strategy as Strategy | undefined,
        semantic: !f["no-semantic"],
      });
      const fmt = f.json ? "json" : (f.format ?? "text");
      if (fmt === "json") console.log(JSON.stringify(r, null, 1));
      else if (fmt === "css") console.log(toCss(r, f.prefix ?? "color"));
      else if (fmt === "design-md") console.log(toDesignMd(r));
      else if (fmt === "meta") console.log(JSON.stringify({ colorMeta: toColorMeta(r) }, null, 1));
      else console.log(toText(r));
      if (!r.ok) process.exitCode = 2;
      return;
    }
    case "nearest": {
      if (!pos.length) throw new Error("Give one or more hex colors.");
      const n = Number(f.limit ?? 3);
      const out = pos.map((hex) => {
        const h = rgbToHex(hexToRgb(hex));
        const near = [...data.colors]
          .map((c) => ({ c, d: deltaE(h, c.hex) }))
          .sort((a, b) => a.d - b.d)
          .slice(0, n);
        return { input: h, oklch: formatOklch(hexToOklch(h)), nearest: near.map(({ c, d }) => ({ name: c.name, hex: c.hex, deltaE: Math.round(d * 1000) / 1000, combinations: c.combinations })) };
      });
      if (f.json) return console.log(JSON.stringify(out, null, 1));
      for (const o of out) {
        console.log(`${swatch(o.input)} ${o.input}  ${o.oklch}`);
        for (const x of o.nearest) console.log(`   ${swatch(x.hex)} ${x.name.padEnd(26)} ${x.hex}  Δ${x.deltaE.toFixed(3)}  in #${x.combinations.join(", #")}`);
      }
      return;
    }
    case "color": {
      const q = pos.join(" ").toLowerCase();
      const hits = data.colors.filter((c) => c.name.toLowerCase().includes(q));
      if (!hits.length) throw new Error(`No Wada color matching "${q}".`);
      for (const h of hits) {
        console.log(`${swatch(h.hex)} ${h.name} ${h.hex}: ${h.combinations.length} combinations`);
        for (const id of h.combinations.slice(0, limit)) console.log("  " + line(getCombo(String(id))).replace(/\n/g, "\n  "));
      }
      return;
    }
    case "sheet": {
      const combos = pos.length ? pos.map(getCombo) : search(data, f).slice(0, Number(f.limit ?? 48));
      const html = contactSheet(combos, data, { mode: (f.mode as Mode) ?? "light" });
      const out = f.out ?? "wada-sheet.html";
      await Bun.write(out, html);
      console.log(`Wrote ${out} (${combos.length} combinations)`);
      return;
    }
    case undefined: case "help": case "--help": case "-h":
      return console.log(HELP);
    default:
      throw new Error(`Unknown command "${cmd}".\n\n${HELP}`);
  }
}

if (import.meta.main) {
  try {
    await main(process.argv.slice(2));
  } catch (e) {
    console.error((e as Error).message);
    process.exit(1);
  }
}
