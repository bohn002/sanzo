---
name: wada-palette
description: Choose a UI color palette from Sanzo Wada's A Dictionary of Color Combinations (348 combinations), map it onto color roles, and make every text and control pair pass WCAG AA. Use when picking, replacing, or colorizing a palette, when starting a new visual direction, or when impeccable's colorize or new-work flow needs colors.
license: MIT
allowed-tools: Bash(bun ${CLAUDE_SKILL_DIR}/scripts/wada.ts *)
---

# wada-palette

Wada's *A Dictionary of Color Combinations* (1933-34) is 348 tested
combinations of 2, 3, or 4 colors drawn from 159 colors. This skill uses it as
the palette source for UI work: you choose the combination, the bundled tool
does the color math, and the result is pinned so later design passes keep to it.

It is a companion to the `impeccable` skill. It does not replace impeccable's
judgment about strategy, hierarchy, or the visual world; it supplies the
colors those decisions need.

## The tool

All commands run with bun. `${CLAUDE_SKILL_DIR}` is this skill's folder,
wherever it is installed (plugin, `~/.claude/skills`, or a project's
`.claude/skills`). Always call the tool through that path:

```sh
bun ${CLAUDE_SKILL_DIR}/scripts/wada.ts search --size 3 --temp cool --sat muted   # filter by traits
bun ${CLAUDE_SKILL_DIR}/scripts/wada.ts show 241                  # colors, OKLCH, pairwise contrast
bun ${CLAUDE_SKILL_DIR}/scripts/wada.ts nearest "#e8590c" "#1c7ed6" # closest Wada colors to brand colors
bun ${CLAUDE_SKILL_DIR}/scripts/wada.ts color "sienna"            # combinations using a named color
bun ${CLAUDE_SKILL_DIR}/scripts/wada.ts sheet 241 13 200 --out wada-sheet.html   # contact sheet
bun ${CLAUDE_SKILL_DIR}/scripts/wada.ts roles 241 --mode light --strategy full   # roles + contrast report
bun ${CLAUDE_SKILL_DIR}/scripts/wada.ts roles 241 --format css    # or design-md | meta | json
```

Write the command out in full each time (no shell variables) so it matches
the skill's allowed-tools rule and runs without a permission prompt. Run
`bun ${CLAUDE_SKILL_DIR}/scripts/wada.ts help` for every flag.

`roles` exits with code 2 if any required check fails (it should not; every
combination passes in every mode and strategy, but check anyway after edits).

## Workflow

1. **Read the context.** Read PRODUCT.md, DESIGN.md, and current tokens if
   they exist. If DESIGN.md already pins a Wada combination, use it; skip to
   step 5 for any new roles. If confirmed brand colors exist, start from
   `nearest` so the palette grows out of them instead of replacing them.
2. **Decide the brief before the colors.** Write one line each for: the
   emotional temperature, light or dark (from the physical scene: who, where,
   what light), and impeccable's color strategy (Restrained, Committed, Full
   palette, Drenched). Translate mood words into filters with
   [reference/traits.md](reference/traits.md).
3. **Shortlist 6-12 combinations** with `search`. Prefer variety across the
   shortlist (different hue families and keys), not twelve near-duplicates.
   Size follows strategy: pairs suit Restrained, triples Committed, quads
   Full palette. Drenched works with any size.
4. **Choose by eye.** Render `sheet` for the shortlist with the intended
   `--mode`, then look at it (open it for the person, or screenshot it).
   When a person is present and the palette is a brand decision, let them
   pick; otherwise pick and state why in one line.
5. **Map roles.** Run `roles <id>` with the mode and strategy. Read the
   report: which roles kept the Wada color exactly, which were tinted, and by
   how much (Δ is OKLab distance; under 0.05 is a close relative, over 0.15
   is a different color in the same hue). See
   [reference/roles.md](reference/roles.md) for what each role is for.
6. **Write tokens** in the project's existing format: `--format css` for
   custom properties (`--prefix` to match the project's naming), `design-md`
   for DESIGN.md frontmatter, `meta` for `.impeccable/design.json` colorMeta.
   Keep one source of truth.
7. **Pin it.** Add the combination to DESIGN.md under Colors and as a brand
   commitment in PRODUCT.md, e.g. "Palette pinned: Wada #241 (Red Orange,
   Pale Lemon Yellow, Isabella Color, Dark Medici Blue)". impeccable honors
   pinned palettes, so colorize, bolder, polish, and audit will keep to it.

## Rules

- Keep hues from the combination. Lightness and chroma may move; hue should
  not. New colors (semantic states, data series) come from the 159-color set
  via `roles` or `nearest`, never invented.
- Respect proportion. Wada's combinations are about balance; one color owns
  the ground or a field, the others are smaller. Do not give four colors
  equal area.
- Do not use the accent as body link color when its "as link text" check is
  only advisory (under 4.5:1). Underline links in the text color instead, or
  use a tinted accent that passes.
- The hex values are a screen approximation of print (SWOP CMYK to sRGB). If
  someone compares against the book and wants a closer match, nudge the hex
  and record it; do not change the combination.
- Credit the source in DESIGN.md ("Sanzo Wada, A Dictionary of Color
  Combinations"). Data: MIT, see LICENSE-DATA.md.

## With impeccable

- `/impeccable colorize`: run this skill at "Choose a strategy" and "Build
  roles, not a bag of swatches"; hand the roles back for application.
- New work (`new-work.md`): when the direction is open, a Wada combination
  is a strong antidote to the default cream-and-serif palette. When the
  concept roll assigns a world with its own palette, the world wins; use
  `nearest` to pull its colors onto Wada relatives only if the person asks.
- `/impeccable document`: use `--format design-md` and `--format meta` so
  DESIGN.md and design.json carry Wada names and provenance.
- `/impeccable audit` will re-check contrast; `roles` output should already
  pass.
