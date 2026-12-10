# VitalPulse design system — Warm Clinical Minimalism

Calm, editorial, legible. Health information is read, not skimmed: hierarchy comes from type
and spacing, not boxes, colour or motion. Tokens live in `src/app/globals.css`; this file is
the reference and the rules.

## Colour

All text pairs meet WCAG AA (4.5:1); body text is far above it. Contrast is against `canvas`
unless noted.

| Token (CSS var → Tailwind) | Hex | Use | Contrast |
|---|---|---|---|
| `--canvas` → `bg-background` | `#FAF8F4` | Page background, warm off-white | — |
| `--stone` → `bg-stone` / `bg-muted` | `#F1EDE5` | The few raised surfaces: upload panel, notices | — |
| `--ink` → `text-foreground` | `#1E2226` | Headings, body text | 15.1:1 |
| `--ink-2` → `text-ink-2` | `#4B5561` | Secondary text | 7.1:1 |
| `--ink-3` → `text-muted-foreground` | `#5E6872` | Meta, captions, column headers | 5.4:1 (4.9:1 on stone) |
| `--hairline` → `border-border` | `#E2DCD1` | 1px dividers | non-text |
| `--control` → `border-input` | `#8F877A` | Input, select and checkbox borders | 3.6:1 (≥3:1 UI rule) |
| `--brand` → `bg-primary` / `text-primary` | `#2D6A62` | The one accent: links, primary button, focus ring | 5.9:1; white on it 6.3:1 |
| `--brand-tint` → `bg-accent` | `#E6EFEC` | Hover and selected backgrounds | — |
| `--ok` / `--ok-bg` | `#2E6A4C` / `#E7F0E9` | Status: in range, optimal, good | 5.5:1 |
| `--warn` / `--warn-bg` | `#8A5A12` / `#F6EDDA` | Status: below or above range, needs attention | 5.1:1 |
| `--bad` / `--bad-bg` | `#9A2F2A` / `#F6E4E1` | Status: critical, concern; destructive actions | 6.1:1 |

Never: purple or indigo, neon, decorative gradients, heavy drop shadows. Depth comes from
hairlines and spacing.

## Type

- **Headings, wordmark:** Newsreader (editorial serif with optical sizing), weight 400–500 →
  `font-heading`.
- **Interface and body:** Source Sans 3 (humanist sans) → `font-sans`.
- **Numbers** (lab values, units, dates, doses): `num` utility = `tabular-nums lining-nums`.
- Both are self-hosted by `next/font` — no requests to Google at runtime.

| Role | Font | Size / line height | Tailwind |
|---|---|---|---|
| Display (dashboard title) | serif | 48px / 1.1 | `text-display` |
| H1 | serif | 36px / 1.15 | `text-h1` |
| H2 | serif | 28px / 1.2 | `text-h2` |
| H3 | serif | 22px / 1.25 | `text-h3` |
| Reading (health guidance) | sans | 18px / 1.65, max 65ch | `text-read` + `max-w-prose` |
| Interface, tables | sans | 16px / 1.5 | `text-base` |
| Meta, labels | sans | 14px / 1.4 | `text-meta` |

No text used as body copy is smaller than 16px; 14px is for meta and labels only.

## Space, shape, motion

- **Spacing:** 4px base — 4, 8, 12, 16, 24, 32, 48, 64, 96. Separate sections with 64–96px
  of space, not card borders.
- **Radii:** 6px controls (`rounded-md`), 10px panels (`rounded-lg`), full only for status labels.
- **Touch targets:** every button, select, input, tab, chip and row action is at least
  44×44px (`h-11` / `size-11`).
- **Focus:** 2px `brand` outline with a 2px offset on every interactive element, keyboard only.
- **Motion:** colour transitions ≤150ms; everything off under `prefers-reduced-motion`.
- **Layout:** content max 1120px; reading text max 65ch; one column for guidance.

## Status — never colour alone

Every status is a text label, with a symbol where direction matters:

| Stored value | Label | Tone |
|---|---|---|
| `OPTIMAL` | Optimal | ok |
| `NORMAL` | In range | ok |
| `LOW` | Below range ↓ | warn |
| `HIGH` | Above range ↑ | warn |
| `CRITICAL` | Critical | bad |

Analysis systems: `OPTIMAL` Optimal, `GOOD` Good, `ATTENTION` Needs attention, `CONCERN` Concern.

## Content rules

- Keep existing copy. Never invent medical claims, credentials, testimonials, metrics or
  compliance badges; mark gaps `[TODO]`.
- Disclaimers and privacy notes are calm, 16px, on `stone` or above a hairline — never styled
  like a cookie banner and never hidden.
- Separate primary actions (upload, generate analysis) from secondary ones; destructive
  actions (delete) sit apart, at the end of the page, with confirmation.
- Avoid: 3-card icon feature rows, logo strips, floating widgets, gratuitous animation,
  nested cards.
