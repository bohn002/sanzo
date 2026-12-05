// Measurable traits for a color and for a combination. These are what
// `wada search` filters on; the agent translates mood words into them
// (see reference/traits.md).
import { contrast, hexToOklch } from "./color.ts";

export type HueFamily =
  | "neutral" | "red" | "orange" | "yellow" | "green"
  | "teal" | "blue" | "violet" | "pink";

/** OKLCH hue angle bands (sRGB primaries sit near red 29, yellow 110, green 142, blue 264). */
const BANDS: [number, HueFamily][] = [
  [15, "pink"], [45, "red"], [80, "orange"], [118, "yellow"], [165, "green"],
  [215, "teal"], [280, "blue"], [330, "violet"], [360, "pink"],
];

export function hueFamily(L: number, C: number, H: number): HueFamily {
  if (C < 0.025 || L > 0.97 || L < 0.12) return "neutral";
  for (const [limit, fam] of BANDS) if (H < limit) return fam;
  return "pink";
}

/** -1 (cool) .. +1 (warm); neutrals count as 0. Peak warmth near red-orange (~45deg). */
export function warmth(C: number, H: number): number {
  if (C < 0.025) return 0;
  return Math.cos(((H - 45) * Math.PI) / 180);
}

export interface ColorTraits {
  oklch: [number, number, number];
  family: HueFamily;
  warmth: number;
}

export function colorTraits(hex: string): ColorTraits {
  const [L, C, H] = hexToOklch(hex);
  return {
    oklch: [round(L, 4), round(C, 4), round(H, 2)],
    family: hueFamily(L, C, H),
    warmth: round(warmth(C, H), 3),
  };
}

export interface ComboTraits {
  temperature: "warm" | "cool" | "mixed" | "neutral";
  warmth: number;          // mean of chromatic colors
  key: "light" | "mid" | "dark";
  lightness: { mean: number; min: number; max: number; spread: number };
  chroma: { mean: number; max: number };
  saturation: "muted" | "moderate" | "vivid";
  families: HueFamily[];   // distinct, in color order
  bestContrast: { ratio: number; pair: [number, number] }; // indexes into combo colors
  passesAA: boolean;       // some pair >= 4.5
  passesAALarge: boolean;  // some pair >= 3
}

export function comboTraits(hexes: string[]): ComboTraits {
  const t = hexes.map(colorTraits);
  const Ls = t.map((x) => x.oklch[0]);
  const Cs = t.map((x) => x.oklch[1]);
  const chromatic = t.filter((x) => x.family !== "neutral");
  const w = chromatic.length ? chromatic.reduce((s, x) => s + x.warmth, 0) / chromatic.length : 0;
  const ws = chromatic.map((x) => x.warmth);
  const temperature: ComboTraits["temperature"] = !chromatic.length
    ? "neutral"
    : ws.some((v) => v > 0.25) && ws.some((v) => v < -0.25) && Math.abs(w) < 0.35
      ? "mixed"
      : w >= 0 ? "warm" : "cool";
  const meanL = avg(Ls);
  const meanC = avg(Cs);
  let best = { ratio: 0, pair: [0, 1] as [number, number] };
  for (let i = 0; i < hexes.length; i++)
    for (let j = i + 1; j < hexes.length; j++) {
      const r = contrast(hexes[i], hexes[j]);
      if (r > best.ratio) best = { ratio: round(r, 2), pair: [i, j] };
    }
  return {
    temperature,
    warmth: round(w, 3),
    key: meanL > 0.72 ? "light" : meanL < 0.5 ? "dark" : "mid",
    lightness: {
      mean: round(meanL, 3), min: round(Math.min(...Ls), 3),
      max: round(Math.max(...Ls), 3), spread: round(Math.max(...Ls) - Math.min(...Ls), 3),
    },
    chroma: { mean: round(meanC, 3), max: round(Math.max(...Cs), 3) },
    saturation: meanC < 0.06 ? "muted" : meanC > 0.12 ? "vivid" : "moderate",
    families: [...new Set(t.map((x) => x.family))],
    bestContrast: best,
    passesAA: best.ratio >= 4.5,
    passesAALarge: best.ratio >= 3,
  };
}

const avg = (xs: number[]) => xs.reduce((s, x) => s + x, 0) / xs.length;
const round = (x: number, d: number) => Math.round(x * 10 ** d) / 10 ** d;
