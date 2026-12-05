// Self-contained HTML contact sheet: each combination as raw swatches plus a
// small UI preview built from `roles`, so a palette can be chosen by eye.
import { assignRoles, type Mode } from "./roles.ts";
import type { Combo, Data } from "./wada.ts";

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

export function contactSheet(combos: Combo[], data: Data, opts: { mode?: Mode; title?: string } = {}): string {
  const mode = opts.mode ?? "light";
  const cards = combos.map((c) => {
    const r = assignRoles(c, data.colors, { mode, semantic: false });
    const v = Object.fromEntries(r.roles.map((x) => [x.role, x.hex]));
    const bands = c.hexes
      .map((h, i) => `<div class="band" style="background:${h}" title="${esc(c.names[i])} ${h}"><span>${esc(c.names[i])}<br>${h}</span></div>`)
      .join("");
    const t = c.traits;
    const accents = ["accent", "accent-2", "accent-3"].filter((k) => v[k])
      .map((k) => `<i style="background:${v[k]}"></i>`).join("");
    const fails = r.checks.filter((x) => !x.pass && x.kind !== "advisory").length;
    return `<article class="card" id="c${c.id}">
  <header><b>#${c.id}</b><span>${t.temperature} · ${t.key} · ${t.saturation} · best ${t.bestContrast.ratio}:1</span></header>
  <div class="bands">${bands}</div>
  <div class="ui" style="background:${v.canvas};color:${v.text}">
    ${v.field ? `<div class="field" style="background:${v.field};color:${v["on-field"]}">Field</div>` : ""}
    <div class="panel" style="background:${v.surface};border-color:${v.border}">
      <h3>Heading text</h3>
      <p style="color:${v["text-muted"]}">Secondary text sits here.</p>
      <div class="row"><button style="background:${v.accent};color:${v["on-accent"]}">Action</button>
      <a style="color:${v.accent}">Link</a><span class="dots">${accents}</span></div>
    </div>
  </div>
  <footer><span>${r.strategy} · ${fails ? `<em>${fails} check${fails > 1 ? "s" : ""} fail</em>` : "AA passes"}</span><code>wada roles ${c.id} --mode ${mode}</code></footer>
</article>`;
  });
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(opts.title ?? "Wada contact sheet")}</title>
<style>
  :root { color-scheme: light; font: 14px/1.4 ui-sans-serif, system-ui, sans-serif; }
  body { margin: 0; padding: 24px; background: #ecebe6; color: #1d1d1b; }
  h1 { font-size: 18px; margin: 0 0 16px; font-weight: 600; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 16px; }
  .card { background: #fff; border-radius: 6px; overflow: hidden; box-shadow: 0 1px 2px rgb(0 0 0 / .08); display: flex; flex-direction: column; }
  .card header, .card footer { display: flex; justify-content: space-between; gap: 8px; padding: 8px 10px; font-size: 12px; color: #555; }
  .card header b { color: #1d1d1b; font-size: 14px; }
  .bands { display: flex; height: 110px; }
  .band { flex: 1; display: flex; align-items: flex-end; }
  .band span { font-size: 10px; padding: 4px 6px; background: rgb(255 255 255 / .82); color: #222; margin: 6px; border-radius: 3px; opacity: 0; transition: opacity .15s; }
  .bands:hover .band span { opacity: 1; }
  .ui { padding: 12px; }
  .field { padding: 10px 12px; margin: -12px -12px 12px; font-weight: 600; }
  .panel { border: 1px solid; border-radius: 6px; padding: 12px; }
  .panel h3 { margin: 0 0 4px; font-size: 16px; }
  .panel p { margin: 0 0 10px; }
  .row { display: flex; align-items: center; gap: 12px; }
  button { border: 0; border-radius: 4px; padding: 6px 12px; font: inherit; font-weight: 600; }
  a { text-decoration: underline; }
  .dots { margin-left: auto; display: flex; gap: 4px; }
  .dots i { width: 14px; height: 14px; border-radius: 50%; display: block; }
  footer em { color: #b3261e; font-style: normal; }
  code { font-size: 11px; }
</style></head>
<body><h1>${esc(opts.title ?? "Wada contact sheet")} · ${combos.length} combinations · ${mode} mode</h1>
<div class="grid">
${cards.join("\n")}
</div></body></html>
`;
}
