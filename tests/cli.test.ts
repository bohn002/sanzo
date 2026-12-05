import { expect, test } from "bun:test";
import { loadData, search } from "../skills/wada-palette/scripts/wada.ts";

const data = await loadData();
const run = (...args: string[]) =>
  Bun.spawnSync(["bun", "skills/wada-palette/scripts/wada.ts", ...args], { env: { ...process.env, NO_COLOR: "1" } });

test("search filters combine", () => {
  const out = search(data, { size: "3", temp: "cool", aa: true });
  expect(out.length).toBeGreaterThan(0);
  for (const c of out) {
    expect(c.size).toBe(3);
    expect(c.traits.temperature).toBe("cool");
    expect(c.traits.passesAA).toBe(true);
  }
  for (const c of search(data, { has: "teal", without: "pink" })) {
    expect(c.traits.families).toContain("teal");
    expect(c.traits.families).not.toContain("pink");
  }
});

test("roles --format css emits custom properties", () => {
  const p = run("roles", "241", "--format", "css");
  expect(p.exitCode).toBe(0);
  const css = p.stdout.toString();
  expect(css).toContain("--color-canvas:");
  expect(css).toContain("Wada #241");
});

test("nearest finds an exact Wada color at distance zero", () => {
  const p = run("nearest", "#ae5224", "--json");
  const out = JSON.parse(p.stdout.toString());
  expect(out[0].nearest[0].name).toBe("Burnt Sienna");
  expect(out[0].nearest[0].deltaE).toBe(0);
});

test("unknown combination exits with an error", () => {
  const p = run("show", "999");
  expect(p.exitCode).toBe(1);
  expect(p.stderr.toString()).toContain("1-348");
});
