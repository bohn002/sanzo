// Color math with no dependencies: sRGB <-> OKLab/OKLCH, WCAG 2.x contrast,
// and gamut mapping by chroma reduction (hue and lightness held fixed).

export type RGB = [number, number, number]; // 0..255
export type OKLab = [number, number, number]; // L 0..1, a, b
export type OKLCH = [number, number, number]; // L 0..1, C >= 0, H degrees 0..360

const clamp = (x: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));

export function hexToRgb(hex: string): RGB {
  let h = hex.trim().replace(/^#/, "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  if (!/^[0-9a-f]{6}$/i.test(h)) throw new Error(`Not a hex color: ${hex}`);
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB;
}

export function rgbToHex([r, g, b]: RGB): string {
  return "#" + [r, g, b].map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, "0")).join("");
}

const toLinear = (v: number) => {
  const c = v / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
const fromLinear = (c: number) =>
  255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

export function rgbToOklab([r, g, b]: RGB): OKLab {
  const lr = toLinear(r), lg = toLinear(g), lb = toLinear(b);
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

/** Linear sRGB (unclamped, so callers can test gamut). */
function oklabToLinear([L, a, b]: OKLab): [number, number, number] {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

export function oklabToRgb(lab: OKLab): RGB {
  return oklabToLinear(lab).map((c) => fromLinear(clamp(c))) as RGB;
}

export function oklabToOklch([L, a, b]: OKLab): OKLCH {
  const C = Math.hypot(a, b);
  let H = (Math.atan2(b, a) * 180) / Math.PI;
  if (H < 0) H += 360;
  return [L, C, C < 1e-4 ? 0 : H];
}

export function oklchToOklab([L, C, H]: OKLCH): OKLab {
  const r = (H * Math.PI) / 180;
  return [L, C * Math.cos(r), C * Math.sin(r)];
}

export const hexToOklch = (hex: string) => oklabToOklch(rgbToOklab(hexToRgb(hex)));

export function inGamut(lch: OKLCH, eps = 1e-4): boolean {
  return oklabToLinear(oklchToOklab(lch)).every((c) => c >= -eps && c <= 1 + eps);
}

/** Reduce chroma until the color fits sRGB. Lightness and hue are kept. */
export function gamutMap([L, C, H]: OKLCH): OKLCH {
  L = clamp(L);
  if (inGamut([L, C, H])) return [L, C, H];
  let lo = 0, hi = C;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (inGamut([L, mid, H])) lo = mid;
    else hi = mid;
  }
  return [L, lo, H];
}

export function oklchToHex(lch: OKLCH): string {
  return rgbToHex(oklabToRgb(oklchToOklab(gamutMap(lch))));
}

export function formatOklch([L, C, H]: OKLCH): string {
  return `oklch(${(L * 100).toFixed(1)}% ${C.toFixed(3)} ${H.toFixed(1)})`;
}

/** WCAG 2.x relative luminance. */
export function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map(toLinear);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
  const la = luminance(a), lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** Euclidean distance in OKLab (roughly "just noticeable" near 0.02). */
export function deltaE(a: string, b: string): number {
  const [l1, a1, b1] = rgbToOklab(hexToRgb(a));
  const [l2, a2, b2] = rgbToOklab(hexToRgb(b));
  return Math.hypot(l1 - l2, a1 - a2, b1 - b2);
}

/**
 * Move `fg` along OKLCH lightness (hue kept, chroma eased toward the ends)
 * until it reaches `target` contrast against `bg`. Returns null if even
 * black or white in that hue cannot reach it.
 */
export function adjustForContrast(
  fg: string,
  bg: string,
  target: number,
  direction?: "lighter" | "darker",
): string | null {
  if (contrast(fg, bg) >= target) return fg;
  const [L0, C0, H] = hexToOklch(fg);
  const dir = direction ?? (luminance(bg) > 0.18 ? "darker" : "lighter");
  const end = dir === "darker" ? 0 : 1;
  const at = (t: number) => {
    const L = L0 + (end - L0) * t;
    // Near black/white keep less chroma, as impeccable's colorize.md advises.
    const edge = Math.min(L, 1 - L) / Math.max(1e-6, Math.min(L0, 1 - L0));
    const C = C0 * clamp(edge);
    return oklchToHex([L, C, H]);
  };
  if (contrast(at(1), bg) < target) return null;
  let lo = 0, hi = 1;
  for (let i = 0; i < 30; i++) {
    const mid = (lo + hi) / 2;
    if (contrast(at(mid), bg) >= target) hi = mid;
    else lo = mid;
  }
  return at(hi);
}

/** A tint of `hex` at the given OKLCH lightness, chroma scaled by `chromaScale`. */
export function tint(hex: string, L: number, chromaScale = 1): string {
  const [, C, H] = hexToOklch(hex);
  return oklchToHex([L, C * chromaScale, H]);
}
