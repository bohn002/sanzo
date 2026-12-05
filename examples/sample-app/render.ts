// Render the sample app with roles from a few Wada combinations.
//   bun examples/sample-app/render.ts 241:light 241:dark 13:light:restrained ...
import { assignRoles, type Mode, type Strategy } from "../../skills/wada-palette/scripts/roles.ts";
import { toCss } from "../../skills/wada-palette/scripts/emit.ts";
import { loadData } from "../../skills/wada-palette/scripts/wada.ts";

const data = await loadData();
const template = await Bun.file(new URL("template.html", import.meta.url)).text();
const outDir = new URL("out/", import.meta.url).pathname;
const specs = process.argv.slice(2);
if (!specs.length) throw new Error("Usage: render.ts <id>:<mode>[:<strategy>] ...");
for (const spec of specs) {
  const [id, mode = "light", strategy] = spec.split(":");
  const combo = data.combinations.find((c) => c.id === Number(id));
  if (!combo) throw new Error(`No combination ${id}`);
  const r = assignRoles(combo, data.colors, { mode: mode as Mode, strategy: strategy as Strategy | undefined });
  const caption = `Wada #${r.combination}: ${r.names.join(", ")} · ${r.mode} · ${r.strategy} · ${r.ok ? "AA passes" : "checks fail"}`;
  const html = template.replace("/*TOKENS*/", toCss(r)).replace("/*CAPTION*/", caption);
  const file = `${outDir}wada-${r.combination}-${r.mode}-${r.strategy}.html`;
  await Bun.write(file, html);
  console.log(file);
}
