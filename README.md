# sanzo

`wada-palette`: a Claude Code skill that picks UI palettes from Sanzo Wada's
*A Dictionary of Color Combinations*, maps them onto color roles, and makes
every text and control pair pass WCAG AA. It is a companion to the
[impeccable](https://github.com/pbakaus/impeccable) design skill.

See [PLAN.md](PLAN.md) for the design and [the skill](skills/wada-palette/SKILL.md)
for how an agent uses it.

## Install

The skill is the `skills/wada-palette` folder. Link it where Claude Code
looks for skills, globally or per project:

```sh
ln -s "$PWD/skills/wada-palette" ~/.claude/skills/wada-palette
```

It needs [bun](https://bun.sh) and has no other dependencies.

## Try it

```sh
bun run wada search --size 3 --temp cool
bun run wada roles 241 --mode dark
bun run wada sheet --size 4 --sat vivid --out sheet.html
```

## Develop

```sh
bun install            # types only
bun test
bun run typecheck
bun run build:data     # regenerate data/combinations.json from the pinned source
bun run verify:data    # integrity + cross-check, writes docs/data-verification.md
```

## Credits

Palettes: Sanzo Wada, *A Dictionary of Color Combinations* (Seigensha Art).
Data: [mattdesl/dictionary-of-colour-combinations](https://github.com/mattdesl/dictionary-of-colour-combinations)
(MIT), derived from [dblodorn/sanzo-wada](https://github.com/dblodorn/sanzo-wada) (MIT).
See [LICENSE-DATA.md](skills/wada-palette/LICENSE-DATA.md).

## Sample app

`examples/sample-app` is a small dashboard styled only through the role
tokens. Render it with any combination, mode, and strategy:

```sh
bun examples/sample-app/render.ts 241:light 241:dark 139:light:committed 251:light:drenched
```

Files land in `examples/sample-app/out/` (git-ignored).
