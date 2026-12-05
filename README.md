# sanzo

`wada-palette`: a Claude Code skill that picks UI palettes from Sanzo Wada's
*A Dictionary of Color Combinations*, maps them onto color roles, and makes
every text and control pair pass WCAG AA. It is a companion to the
[impeccable](https://github.com/pbakaus/impeccable) design skill.

See [PLAN.md](PLAN.md) for the design and [the skill](skills/wada-palette/SKILL.md)
for how an agent uses it.

## Install

You need [bun](https://bun.sh); the skill has no other dependencies.

**As a Claude Code plugin** (recommended; updates with `/plugin update`):

```
/plugin marketplace add bohn002/sanzo
/plugin install wada-palette@sanzo
```

or from a shell: `claude plugin marketplace add bohn002/sanzo && claude plugin install wada-palette@sanzo`.

**As a plain skill**, from a clone of this repo:

```sh
./install.sh                       # link into ~/.claude/skills (git pull updates it)
./install.sh --copy                # copy instead of link
./install.sh --project ~/code/app  # into that project's .claude/skills
./install.sh --uninstall           # remove (add --project DIR for a project install)
```

Restart Claude Code after installing. The skill loads on its own when a
design task needs a palette, or run it as `/wada-palette`.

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

## License

Code: MIT, see [LICENSE](LICENSE). Data: MIT, see
[LICENSE-DATA.md](skills/wada-palette/LICENSE-DATA.md).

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
