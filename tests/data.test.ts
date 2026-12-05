import { expect, test } from "bun:test";
import { loadData } from "../skills/wada-palette/scripts/wada.ts";

const data = await loadData();

test("has the book's 159 colors and 348 combinations", () => {
  expect(data.colors.length).toBe(159);
  expect(data.combinations.length).toBe(348);
});

test("combination sizes follow the book: 1-120 pairs, 121-240 triples, 241-348 quads", () => {
  for (const c of data.combinations) {
    const want = c.id <= 120 ? 2 : c.id <= 240 ? 3 : 4;
    expect(c.size).toBe(want);
    expect(c.colors.length).toBe(want);
  }
});

test("color and combination indexes agree both ways", () => {
  for (const c of data.combinations)
    for (const i of c.colors) expect(data.colors[i].combinations).toContain(c.id);
});

test("CMYK values are real percentages", () => {
  for (const c of data.colors) for (const v of c.cmyk) expect(v >= 0 && v <= 100).toBe(true);
});
