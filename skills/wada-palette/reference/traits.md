# Mood words to search filters

The data has no mood tags: moods are subjective and the book has none. Every
trait below is computed from OKLCH, so translate the brief into these and
then judge the shortlist by eye.

| Trait | Values | Computed from |
|---|---|---|
| `--temp` | warm, cool, mixed, neutral | mean warmth of chromatic colors (cosine of hue distance from red-orange); mixed = clear warm and cool members that roughly cancel |
| `--key` | light, mid, dark | mean OKLCH lightness: > 0.72 light, < 0.50 dark |
| `--sat` | muted, moderate, vivid | mean OKLCH chroma: < 0.06 muted, > 0.12 vivid |
| `--has` / `--without` | neutral red orange yellow green teal blue violet pink | hue band of each color (chroma < 0.025 is neutral) |
| `--aa`, `--contrast N` | | best WCAG ratio between any two colors in the combination |
| `--size` | 2, 3, 4 | number of colors |

The book leans warm: 164 warm, 158 mixed, 25 cool, 1 neutral. Cool searches
return few results; widen with `--temp mixed --has blue` or `--has teal`.

## Starting points

| Brief says | Try |
|---|---|
| calm, quiet, clinical, nordic | `--temp cool --sat muted` or `--sat moderate --has blue,neutral` |
| warm, earthy, crafted, autumn | `--temp warm --sat muted` or `--has orange,yellow --key mid` |
| playful, kids, energetic | `--sat vivid --size 4`, `--temp mixed` |
| editorial, serious, archival | `--key dark --sat muted`, `--has neutral` |
| luxurious, deep | `--key dark --has violet` or `--has red --key dark` |
| fresh, botanical | `--has green,yellow`, `--has teal --key light` |
| spring | `--key light --has green` or `--has green,pink` |
| summer | `--sat vivid --has yellow,teal` |
| autumn | `--temp warm --has orange,red --key mid` |
| winter | `--temp cool --key light` or `--has blue --key dark` |
| high-legibility dashboard | `--aa --sat muted` plus a restrained strategy |

These are starting points. If a shortlist looks wrong, change the filters
rather than forcing a combination that only matches on paper.
