# Roles and strategies

`wada roles <id>` maps a combination onto impeccable's color roles. Every
derived color keeps its source hue and is reported with the Wada color it
came from.

## Roles

| Role | Use | Required check |
|---|---|---|
| `canvas` | page ground | |
| `surface` | cards, panels, raised areas | |
| `text` | body and headings; aims for 7:1, never under 4.5:1 | 4.5 on canvas and surface |
| `text-muted` | secondary text, captions | 4.5 on canvas and surface |
| `border` | dividers, input outlines | advisory 1.5 |
| `accent` | primary action, selection, focus | 3 on canvas |
| `accent-2`, `accent-3` | secondary accents, tags, illustration, data | 3 on canvas |
| `on-accent` | label on a primary button | 4.5 on accent |
| `field`, `on-field` | Committed only: the color that owns large regions, and text on it | 4.5 |
| `focus` | focus ring (same as accent) | 3 on canvas |
| `error`, `warning`, `success`, `info` (+ `-text`) | nearest Wada hues to the usual conventions, tinted to fit | 3 / 4.5 |

Advisory checks are reported as `note`, not failures. The common one is
"accent / canvas (as link text)": an accent at 3:1 is fine for a button but
too light for inline links.

## How colors are assigned

- **Ground**: light mode takes the lightest color, dark mode the darkest,
  and tints it to OKLCH L 0.97 / 0.19 with chroma capped low. Full palette
  keeps it untinted when it is already light or dark enough. Drenched uses
  the most chromatic color as-is.
- **Text**: the color at the other end of lightness, moved along lightness
  (hue fixed, chroma eased near black and white) until it passes.
- **Accents**: remaining colors by chroma. Restrained keeps 1, Committed 2,
  Full and Drenched 3.
- **on-accent**: the canvas or text color, whichever reads better. If it
  still falls short, the tool either nudges the label or deepens the button,
  whichever stays closer to the Wada colors.

## Strategy defaults

| Size | Default | Also good |
|---|---|---|
| 2 | restrained | committed, drenched |
| 3 | committed | full, restrained |
| 4 | full | drenched, committed |

Pass `--strategy` to override. Drenched ignores `--mode` for the canvas
(the color is the surface), but text direction still adapts.
