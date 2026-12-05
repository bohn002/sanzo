import { describe, expect, test } from "bun:test";
import {
  adjustForContrast, contrast, gamutMap, hexToOklch, inGamut, oklchToHex,
} from "../skills/wada-palette/scripts/color.ts";

describe("OKLCH conversion", () => {
  test("matches reference values for sRGB primaries", () => {
    const [L, C, H] = hexToOklch("#ff0000");
    expect(L).toBeCloseTo(0.628, 3);
    expect(C).toBeCloseTo(0.2577, 3);
    expect(H).toBeCloseTo(29.23, 1);
    const [Lw, Cw] = hexToOklch("#ffffff");
    expect(Lw).toBeCloseTo(1, 4);
    expect(Cw).toBeLessThan(1e-4);
  });

  test("round-trips every 8-bit gray and a spread of colors", () => {
    for (const hex of ["#000000", "#808080", "#ae5224", "#547076", "#ffefae", "#051230", "#00ff00"])
      expect(oklchToHex(hexToOklch(hex))).toBe(hex);
  });

  test("gamut mapping keeps lightness and hue, lowers chroma", () => {
    const out = gamutMap([0.9, 0.3, 150]);
    expect(inGamut(out)).toBe(true);
    expect(out[0]).toBe(0.9);
    expect(out[2]).toBe(150);
    expect(out[1]).toBeLessThan(0.3);
  });
});

describe("WCAG contrast", () => {
  test("black on white is 21:1 and symmetric", () => {
    expect(contrast("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(contrast("#ffffff", "#000000")).toBeCloseTo(21, 5);
  });
  test("known pair: #767676 on white is just over 4.5", () => {
    expect(contrast("#767676", "#ffffff")).toBeCloseTo(4.54, 2);
  });
});

describe("adjustForContrast", () => {
  test("returns the input when it already passes", () => {
    expect(adjustForContrast("#000000", "#ffffff", 4.5)).toBe("#000000");
  });
  test("reaches the target and keeps the hue", () => {
    const out = adjustForContrast("#dd4027", "#ffefae", 4.5)!;
    expect(contrast(out, "#ffefae")).toBeGreaterThanOrEqual(4.5);
    expect(Math.abs(hexToOklch(out)[2] - hexToOklch("#dd4027")[2])).toBeLessThan(3);
  });
  test("returns null when the target is impossible", () => {
    expect(adjustForContrast("#777777", "#777777", 25)).toBeNull();
  });
});
