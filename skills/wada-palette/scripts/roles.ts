// Map a Wada combination onto impeccable's color roles for a strategy and
// mode, deriving tints in OKLCH (hue kept) until WCAG AA holds.
import {
  adjustForContrast, contrast, deltaE, formatOklch, hexToOklch, luminance, oklchToHex,
} from "./color.ts";

export type Mode = "light" | "dark";
export type Strategy = "restrained" | "committed" | "full" | "drenched";

export interface WadaColor {
  index: number; name: string; hex: string; oklch: [number, number, number];
  family: string; chapter: number; cmyk: number[]; combinations: number[];
}

export interface Role {
  role: string;
  hex: string;
  oklch: string;
  source: { name: string; hex: string; index: number };
  adjusted: boolean;
  deltaE: number; // OKLab distance from the Wada source color
  note: string;
}

export interface Check { pair: string; ratio: number; min: number; pass: boolean; kind: string }

export interface RoleResult {
  combination: number;
  names: string[];
  mode: Mode;
  strategy: Strategy;
  roles: Role[];
  checks: Check[];
  ok: boolean;
}

export const DEFAULT_STRATEGY: Record<number, Strategy> = { 2: "restrained", 3: "committed", 4: "full" };

const L = (c: WadaColor) => c.oklch[0];
const C = (c: WadaColor) => c.oklch[1];

export function assignRoles(
  combo: { id: number; colors: number[] },
  all: WadaColor[],
  opts: { mode?: Mode; strategy?: Strategy; semantic?: boolean } = {},
): RoleResult {
  const mode = opts.mode ?? "light";
  const cols = combo.colors.map((i) => all[i]);
  const strategy = opts.strategy ?? DEFAULT_STRATEGY[cols.length] ?? "full";
  const roles: Role[] = [];
  const checks: Check[] = [];

  const make = (role: string, hex: string, src: WadaColor, note = ""): Role => {
    const r: Role = {
      role, hex, oklch: formatOklch(hexToOklch(hex)),
      source: { name: src.name, hex: src.hex, index: src.index },
      adjusted: hex.toLowerCase() !== src.hex.toLowerCase(),
      deltaE: Math.round(deltaE(hex, src.hex) * 1000) / 1000,
      note,
    };
    roles.push(r);
    return r;
  };
  const check = (pair: string, a: string, b: string, min: number, kind: string) =>
    checks.push({ pair, ratio: round2(contrast(a, b)), min, pass: contrast(a, b) >= min - 1e-9, kind });

  const byLight = [...cols].sort((a, b) => L(b) - L(a)); // lightest first
  const byChroma = [...cols].sort((a, b) => C(b) - C(a));
  const light = mode === "light";

  // 1. Ground: canvas and surface.
  let groundSrc: WadaColor;
  let canvas: string;
  if (strategy === "drenched") {
    // The surface IS the color: the most chromatic color, unadjusted.
    groundSrc = byChroma[0];
    canvas = groundSrc.hex;
  } else {
    groundSrc = light ? byLight[0] : byLight[byLight.length - 1];
    const [gl, gc, gh] = groundSrc.oklch;
    const wantL = light ? 0.97 : 0.19;
    const keepsRaw = strategy === "full" && (light ? gl >= 0.88 : gl <= 0.27);
    canvas = keepsRaw ? groundSrc.hex : oklchToHex([wantL, Math.min(gc * 0.35, light ? 0.02 : 0.03), gh]);
  }
  const canvasRole = make("canvas", canvas, groundSrc,
    strategy === "drenched" ? "page ground is the color itself" : "page ground, tinted from the palette");
  // Text goes toward whichever end of lightness has more room against the canvas.
  const canvasDark = contrast("#ffffff", canvas) > contrast("#000000", canvas);
  const [cl, cc, ch] = hexToOklch(canvas);
  // Surfaces step away from the text so text contrast only improves on a
  // drenched ground; on light/dark grounds keep the usual elevation direction.
  const surfaceUp = strategy === "drenched" ? !canvasDark : canvasDark;
  const surface = oklchToHex([surfaceUp ? Math.min(1, cl + 0.05) : Math.max(0, cl - 0.035), cc, ch]);
  make("surface", surface, groundSrc, surfaceUp ? "raised panels, one step lighter" : "cards and panels, one step darker");

  // 2. Text, from the color at the other end of lightness.
  const others = cols.filter((c) => c !== groundSrc);
  const inkSrc = [...others].sort((a, b) => canvasDark ? L(b) - L(a) : L(a) - L(b))[0] ?? groundSrc;
  const towards = canvasDark ? "lighter" : "darker";
  const fit = (hex: string, target: number, ...bgs: string[]) => {
    let out: string | null = hex;
    // Repeat because nudging against one background can undo the other.
    for (let pass = 0; pass < 3 && out; pass++)
      for (const bg of bgs) out = out && adjustForContrast(out, bg, target, towards);
    return out;
  };
  // Aim for AAA body text where the hue allows, settle for AA, then pure black/white.
  const text = fit(inkSrc.hex, 7, canvas, surface) ?? fit(inkSrc.hex, 4.5, canvas, surface)
    ?? (canvasDark ? "#ffffff" : "#000000");
  make("text", text, inkSrc, "body text");
  const muted = mutedFrom(text, canvas, surface);
  make("text-muted", muted, inkSrc, "secondary text, still AA");
  const [, tc, th] = hexToOklch(text);
  const border = oklchToHex([cl + (canvasDark ? 0.14 : -0.14), Math.max(cc, tc * 0.3), canvasDark ? th : ch]);
  make("border", border, groundSrc, "dividers and input outlines");

  // 3. Accents: remaining colors by chroma.
  // Committed: the most chromatic color becomes the field, so the accent
  // must be a different color or buttons vanish against the field.
  const fieldSrc = strategy === "committed" ? byChroma.find((c) => c !== groundSrc) ?? byChroma[0] : undefined;
  let accentPool = byChroma.filter((c) => c !== groundSrc && c !== fieldSrc);
  if (!accentPool.length && fieldSrc) accentPool = [fieldSrc];
  if (!accentPool.length) accentPool = [inkSrc];
  const accentNames = ["accent", "accent-2", "accent-3"];
  const accents: Role[] = [];
  const limit = strategy === "restrained" ? 1 : strategy === "committed" ? 2 : 3;
  for (const src of accentPool.slice(0, limit)) {
    const name = accentNames[accents.length];
    const hex = adjustForContrast(src.hex, canvas, 3, towards) ?? text;
    accents.push(make(name, hex, src, accents.length === 0 ? "primary action, links, selection" : "secondary accent"));
  }

  // Committed: one saturated color owns large regions (hero, bands).
  if (fieldSrc) {
    const field = make("field", fieldSrc.hex, fieldSrc, "owns 30-60% of the surface: hero, section bands");
    const onField = bestOn(field.hex, [canvas, text]);
    make("on-field", onField, contrast(onField, canvas) <= contrast(onField, text) ? groundSrc : inkSrc, "text on field");
    check("on-field / field", onField, field.hex, 4.5, "text");
    const btn = accents[0];
    if (btn && btn.source.index !== fieldSrc.index) check("accent / field", btn.hex, field.hex, 3, "advisory");
    else check("accent / field (same color: give buttons on the field the on-field color)", field.hex, field.hex, 3, "advisory");
  }

  const primary = accents[0];
  // Label on the primary button: either nudge the label (a tint of canvas or
  // text) or deepen/lift the button itself, whichever moves less from Wada.
  const labelSrcs: [string, WadaColor][] = [[canvas, groundSrc], [text, inkSrc]];
  labelSrcs.sort((a, b) => contrast(b[0], primary.hex) - contrast(a[0], primary.hex));
  const [labelBase, labelSrc] = labelSrcs[0];
  let onAccent = labelBase;
  if (contrast(labelBase, primary.hex) < 4.5) {
    const labelDir = luminance(primary.hex) > luminance(labelBase) ? "darker" : "lighter";
    const accentDir = labelDir === "darker" ? "lighter" : "darker";
    const newLabel = adjustForContrast(labelBase, primary.hex, 4.5, labelDir);
    const newAccent = adjustForContrast(primary.hex, labelBase, 4.5, accentDir);
    const costLabel = newLabel ? deltaE(newLabel, labelBase) : Infinity;
    const costAccent = newAccent && contrast(newAccent, canvas) >= 3 ? deltaE(newAccent, primary.hex) : Infinity;
    if (costAccent < costLabel && newAccent) {
      retint(primary, newAccent, all[primary.source.index]);
      primary.note += "; deepened so its label reads";
    } else onAccent = newLabel
      ?? (contrast("#000000", primary.hex) > contrast("#ffffff", primary.hex) ? "#000000" : "#ffffff");
  }
  make("on-accent", onAccent, labelSrc, "label on primary buttons");
  make("focus", primary.hex, all[primary.source.index], "focus ring");

  // 4. Semantic states: nearest Wada hues to the usual conventions.
  if (opts.semantic !== false) {
    const targets: [string, number][] = [["error", 27], ["warning", 75], ["success", 150], ["info", 245]];
    const meanC = cols.reduce((s, c) => s + C(c), 0) / cols.length;
    for (const [name, hue] of targets) {
      const src = nearestHue(all, hue, meanC);
      const hex = adjustForContrast(src.hex, canvas, 3, towards) ?? text;
      make(name, hex, src, `nearest Wada color to the usual ${name} hue`);
      const txt = adjustForContrast(hex, canvas, 4.5, towards) ?? text;
      make(`${name}-text`, txt, src, `${name} text on canvas`);
      check(`${name} / canvas`, hex, canvas, 3, "ui");
      check(`${name}-text / canvas`, txt, canvas, 4.5, "text");
    }
  }

  check("text / canvas", text, canvas, 4.5, "text");
  check("text / surface", text, surface, 4.5, "text");
  check("text-muted / canvas", muted, canvas, 4.5, "text");
  check("text-muted / surface", muted, surface, 4.5, "text");
  for (const a of accents) check(`${a.role} / canvas`, a.hex, canvas, 3, "ui");
  check("on-accent / accent", onAccent, primary.hex, 4.5, "text");
  check("accent / canvas (as link text)", primary.hex, canvas, 4.5, "advisory");
  check("border / canvas", border, canvas, 1.5, "advisory");

  return {
    combination: combo.id, names: cols.map((c) => c.name), mode, strategy, roles, checks,
    ok: checks.filter((c) => c.kind !== "advisory").every((c) => c.pass),
  };
}

function retint(r: Role, hex: string, src: WadaColor) {
  r.hex = hex;
  r.oklch = formatOklch(hexToOklch(hex));
  r.adjusted = hex.toLowerCase() !== src.hex.toLowerCase();
  r.deltaE = Math.round(deltaE(hex, src.hex) * 1000) / 1000;
}

function mutedFrom(text: string, canvas: string, surface: string): string {
  // Walk from text toward the canvas while both pairs stay >= 4.6.
  const [tl, tc, th] = hexToOklch(text);
  const [cl] = hexToOklch(canvas);
  let best = text;
  for (let t = 0; t <= 1; t += 0.02) {
    const hex = oklchToHex([tl + (cl - tl) * t, tc * (1 - t * 0.3), th]);
    if (contrast(hex, canvas) >= 4.6 && contrast(hex, surface) >= 4.6) best = hex;
    else break;
  }
  return best;
}

function bestOn(bg: string, candidates: string[]): string {
  const sorted = [...candidates].sort((a, b) => contrast(b, bg) - contrast(a, bg));
  const top = sorted[0];
  if (contrast(top, bg) >= 4.5) return top;
  const dir = luminance(bg) > 0.18 ? "darker" : "lighter";
  return adjustForContrast(top, bg, 4.5, dir) ?? (dir === "darker" ? "#000000" : "#ffffff");
}

function nearestHue(all: WadaColor[], hue: number, meanC: number): WadaColor {
  const dh = (h: number) => Math.min(Math.abs(h - hue), 360 - Math.abs(h - hue));
  const pool = all.filter((c) => C(c) >= 0.07);
  return pool.sort((a, b) =>
    dh(a.oklch[2]) / 30 + Math.abs(C(a) - meanC) * 4 - (dh(b.oklch[2]) / 30 + Math.abs(C(b) - meanC) * 4),
  )[0];
}

const round2 = (x: number) => Math.round(x * 100) / 100;
