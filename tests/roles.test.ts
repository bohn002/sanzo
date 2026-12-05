import { describe, expect, test } from "bun:test";
import { contrast } from "../skills/wada-palette/scripts/color.ts";
import { assignRoles, type Mode, type Strategy } from "../skills/wada-palette/scripts/roles.ts";
import { loadData } from "../skills/wada-palette/scripts/wada.ts";

const data = await loadData();
const modes: Mode[] = ["light", "dark"];
const strategies: Strategy[] = ["restrained", "committed", "full", "drenched"];

describe("roles", () => {
  test("every combination, mode and strategy passes the required AA checks", () => {
    const failures: string[] = [];
    for (const c of data.combinations)
      for (const mode of modes)
        for (const strategy of strategies) {
          const r = assignRoles(c, data.colors, { mode, strategy });
          if (!r.ok) failures.push(`#${c.id} ${mode} ${strategy}`);
        }
    expect(failures).toEqual([]);
  });

  test("checks agree with recomputed contrast", () => {
    const r = assignRoles(data.combinations[240], data.colors);
    const hex = (role: string) => r.roles.find((x) => x.role === role)!.hex;
    expect(contrast(hex("text"), hex("canvas"))).toBeGreaterThanOrEqual(4.5);
    expect(contrast(hex("on-accent"), hex("accent"))).toBeGreaterThanOrEqual(4.5);
  });

  test("strategy defaults follow combination size", () => {
    expect(assignRoles(data.combinations[0], data.colors).strategy).toBe("restrained");
    expect(assignRoles(data.combinations[130], data.colors).strategy).toBe("committed");
    expect(assignRoles(data.combinations[300], data.colors).strategy).toBe("full");
  });

  test("drenched keeps the most chromatic color as the canvas, unadjusted", () => {
    const r = assignRoles(data.combinations[199], data.colors, { strategy: "drenched" });
    const canvas = r.roles.find((x) => x.role === "canvas")!;
    expect(canvas.adjusted).toBe(false);
  });

  test("committed: the button is never the field color when another color exists", () => {
    for (const c of data.combinations.filter((x) => x.size >= 3)) {
      const r = assignRoles(c, data.colors, { strategy: "committed" });
      const field = r.roles.find((x) => x.role === "field")!;
      const accent = r.roles.find((x) => x.role === "accent")!;
      expect(accent.source.index).not.toBe(field.source.index);
    }
  });

  test("every role names its Wada source color", () => {
    const r = assignRoles(data.combinations[50], data.colors, { mode: "dark" });
    for (const x of r.roles) expect(data.colors[x.source.index].name).toBe(x.source.name);
  });
});
