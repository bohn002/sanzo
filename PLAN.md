# Sanzo: a Wada palette skill for impeccable

Status: phases 1-5 built (2026-12-05); install (phase 6) depends on the open questions

## Goal

Give Claude Code a companion skill, `wada-palette`, that picks a color
combination from Sanzo Wada's *A Dictionary of Color Combinations* (348
combinations of 2 to 4 colors, drawn from 159 colors) whenever a design task
needs a palette, then turns it into a working UI color system: roles, tints,
contrast-checked pairs, and tokens that impeccable already knows how to use.

## What we found

### impeccable (pbakaus/impeccable, Apache-2.0, v4.13.x)

- Installed as `.claude/skills/impeccable/` (`SKILL.md`, `reference/*.md`,
  `scripts/`). `npx impeccable update` rewrites that folder, so **we should
  not edit impeccable itself**. A companion skill survives updates.
- Color lives in three places:
  - `reference/colorize.md`: audit existing color, name a strategy, build
    *roles not swatches* (canvas, surfaces, text, action/focus/selection,
    borders, semantic states, data), prefer **OKLCH**, verify WCAG AA
    (4.5:1 body, 3:1 large text and UI), reduce chroma near white and black.
  - `reference/new-work.md`: pick a strategy first: **Restrained** (tinted
    neutrals + one accent), **Committed** (one saturated color owns 30-60%),
    **Full palette** (3-4 named roles), **Drenched** (the surface is the
    color). It also warns that child-facing and warm subjects drift to
    "cream ground + serif + lamplight" by default.
  - `reference/document.md`: `DESIGN.md` frontmatter holds color tokens
    (descriptive slugs, hex or OKLCH); `.impeccable/design.json` holds
    `colorMeta` (tonal ramps, canonical OKLCH, display names, role hints).
- `SKILL.md` rule: **"The brief wins. Honor pinned ... palettes."** This is
  our hook. If a Wada combination is recorded as a pinned palette in
  `PRODUCT.md` / `DESIGN.md`, every impeccable command will respect it.

### Wada dataset (mattdesl/dictionary-of-colour-combinations, MIT)

- `colors.json`: 159 colors with name, CMYK (from the book), swatch chapter,
  and RGB / hex / Lab converted via U.S. Web Coated SWOP v2 to sRGB
  (relative colorimetric + black point compensation). A fork of
  dblodorn/sanzo-wada with corrections.
- Checked locally: 348 combinations, all present; ids 1-120 are pairs,
  121-240 triples, 241-348 quads, which matches the book's structure.
- Only **135 of 348** combinations contain a pair that already passes 4.5:1,
  and 202 contain a 3:1 pair. So the skill must *derive* text and surface
  tints from palette hues, not just pick from raw swatches.
- Accuracy caveat: CMYK-to-screen is approximate, and Wada's print colors
  are not sRGB. We keep CMYK as the source of truth and record provenance.

## Approach

1. Agent reads the brief (mood, audience, light/dark, impeccable strategy).
2. `wada search` narrows the 348 combinations by measurable traits
   (temperature, lightness spread, chroma, hue families, size, native
   contrast). The agent does the mood interpretation; the tool does the math.
3. `wada sheet` renders a contact sheet of the shortlist so a person (or the
   agent with a screenshot) can choose by eye.
4. `wada roles <id>` maps the chosen colors onto impeccable's roles for a
   given strategy and mode, nudging OKLCH lightness/chroma (hue held fixed)
   until each text and UI pair passes AA, and reports every adjustment.
5. Output tokens in the formats impeccable reads: CSS custom properties,
   `DESIGN.md` frontmatter colors, and `design.json` `colorMeta`, each tagged
   with its source (`Wada #241: Burnt Sienna`).
6. Record "Palette: Wada combination #N" as a pinned commitment so later
   `/impeccable colorize`, `polish`, `audit` keep to it.

Strategy mapping (default, overridable):

| Wada size | Natural impeccable strategy | Role split |
|---|---|---|
| 2 colors | Restrained or Committed | one ground, one accent; neutrals tinted from the ground |
| 3 colors | Committed or Full palette | ground, primary, secondary accent |
| 4 colors | Full palette or Drenched | ground, surface, primary, secondary |

Semantic colors (success, warning, error): keep platform conventions, but
pull the nearest hue from the 159-color set so they sit inside the world.

## Repo layout

```
sanzo/
  PLAN.md
  README.md
  package.json                # bun; dev tooling only, zero runtime deps
  tools/build-data.ts         # colors.json -> combinations.json (+ OKLCH, traits)
  tools/verify-data.ts        # integrity + cross-check report
  skills/wada-palette/        # the installable skill (copy or symlink)
    SKILL.md
    LICENSE-DATA.md           # MIT notice for the dataset
    data/combinations.json    # generated, committed
    reference/roles.md        # mapping rules per strategy and mode
    reference/traits.md       # how mood words map to measurable traits
    scripts/wada.ts           # CLI: search | show | roles | sheet | nearest
    scripts/color.ts          # sRGB/OKLab/OKLCH, WCAG contrast, gamut mapping
  tests/                      # bun test
  examples/sample-app/        # generic dashboard for visual checks
```

Runtime: **bun + TypeScript, no dependencies** (color math is ~150 lines).
`bun skills/wada-palette/scripts/wada.ts ...` is the only thing the skill
calls. Python/uv is only used if we want to reconvert CMYK with ICC profiles.

## Phases

1. **Data** - build `combinations.json` (id, size, colors with name, CMYK,
   hex, OKLCH, swatch chapter) plus computed traits; integrity tests;
   cross-check names and memberships against dblodorn/sanzo-wada and list
   differences.
2. **Color engine + CLI** - OKLCH conversion, contrast, gamut clamp,
   `search`, `show`, `roles`, `nearest` (closest Wada color to any hex,
   via OKLab distance). Unit tests for conversions and contrast.
3. **Contact sheet** - static HTML preview: swatches at true proportion,
   role preview cards (text on ground, button, chip), contrast badges.
4. **SKILL.md + references** - when to trigger, the workflow above, how to
   hand off to impeccable, how to pin the palette.
5. **Sample app** - `examples/sample-app`: a small dashboard themed only
   through role tokens, rendered across combinations, modes, and strategies
   to check the roles look right in a real layout. It caught one bug: in
   Committed, the primary button used the field color and vanished on it.
6. **Install** - symlink into `~/.claude/skills/wada-palette`, and add a
   `.claude-plugin/marketplace.json` so it can be installed with
   `/plugin marketplace add bohn002/sanzo`.

## Open questions

- Skill name: `wada-palette` (proposed).
- Install: global skill on your machines, plugin, or both?
- Do you have the physical book? A dozen photo spot-checks would tell us how
  far the SWOP conversion drifts.
- Repo visibility and license for our code (MIT proposed, to match the data).
