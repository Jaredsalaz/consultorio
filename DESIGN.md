# DESIGN.md — DentalZen Design System

Built using the three-skill pipeline:
1. **Taste** (`design-taste-frontend`) — Editorial architecture, equal edges, disciplined palette from client brand artifact, zero generic AI slop.
2. **Animate** (Emil Kowalski) — Exact compositor-only motion curves (`--ease-out`, `--ease-in-out`, `--ease-drawer`), `scale(0.95)` minimum entrances, tactile `0.97` press, pointer-gated hovers, respectful `prefers-reduced-motion`.
3. **Impeccable** — Craft floor verification (no kickers/eyebrows, no nested cards, no gradient text, contrast >= 4.5:1, themed browser surfaces, responsive 320px–1440px).

## Color Palette (Derived from DentalZen Brand Flyer)
| Token | Value | Role |
|---|---|---|
| `--bg-ivory` | `#FAF8F2` | Primary light ground |
| `--bg-travertine` | `#F1ECE0` | Elevated architectural surface |
| `--bg-obsidian` | `#16120E` | Immersive 3D walkthrough & anatomical lab ground |
| `--bg-espresso` | `#221C16` | Dark elevated surface |
| `--ink-primary` | `#1E1914` | Primary text on ivory (contrast > 15:1) |
| `--ink-muted` | `#5B5042` | Secondary text on ivory (contrast > 7:1) |
| `--ink-light` | `#F7F3EA` | Primary text on obsidian (contrast > 16:1) |
| `--ink-light-muted` | `#C7BCA9` | Secondary text on obsidian (contrast > 9.5:1) |
| `--gold-brand` | `#A8873E` | Champagne brass borders, rules, 3D hardware |
| `--gold-text-light` | `#785D1E` | Accessible gold ink on ivory (contrast 5.6:1) |
| `--gold-text-dark` | `#DFC078` | Luminous champagne gold ink on obsidian (contrast 10.2:1) |
| `--state-success` | `#2E6A4F` | Confirmed appointment states |
| `--state-error` | `#A3382C` | Inline form validation errors |

## Typography
- **Display Serif:** `Cormorant Garamond` (editorial elegance, italic accent emphasis)
- **Body & UI Sans:** `Hanken Grotesk` (clear legibility, 60–72ch measure, `tabular-nums` for prices/times)
- **Measurement Mono:** `JetBrains Mono` (strictly for anatomical specs, room depths, time slots, booking folios)

## Motion Tokens (Emil Kowalski — `animate`)
- `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)`
- `--ease-in-out: cubic-bezier(0.77, 0, 0.175, 1)`
- `--ease-drawer: cubic-bezier(0.32, 0.72, 0, 1)`
- Active press: `transform: scale(0.97)` at `150ms var(--ease-out)`
- Hover motion gated under `@media (hover: hover) and (pointer: fine)`
- `prefers-reduced-motion: reduce` preserves semantic opacity transitions while disabling spatial translation and automatic 3D camera sway.

## Elevation & Geometry
- Architectural arch motif (`border-top-left-radius` / `border-top-right-radius`) echoes the DentalZen brand flyer.
- Elevation declared once (either crisp `1px` border OR soft offset shadow, never both stacked awkwardly).
- Minimum touch target: `44px x 44px` across all interactive controls.
