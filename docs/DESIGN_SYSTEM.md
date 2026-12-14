# NexPulse Design System

## 1. Colour Grade
Graded neutrals; dark is the primary grade and light is tuned independently rather than inverted. Hue is reserved strictly for status (`up`, `warn`, `down`).

| Token | Dark | Light |
|---|---|---|
| `background` | `#0A0C0F` | `#F6F5F2` |
| `surface` (`--card`) | `#111419` | `#FFFFFF` |
| `raised` (`--surface-raised`) | `#181C23` | `#EFEDE9` |
| `hairline` (`--border`) | `#232933` | `#E3E0DA` |
| `text` (`--foreground`) | `#ECEBE7` | `#14171C` |
| `muted text` (`--muted-foreground`) | `#949BA8` | `#5C636F` |
| `status-up` | `#3FCF8E` | `#0E7C4F` |
| `status-warn` | `#E8A33D` | `#A65F00` |
| `status-down` | `#F0556A` | `#C62845` |

## 2. Typography
- **Sans:** Geist Sans (`var(--font-geist-sans)`), tabular numbers (`font-variant-numeric: tabular-nums`).
- **Mono:** Geist Mono (`var(--font-geist-mono)`) for code, IDs, endpoints, and telemetry values only.
- **Scale:** Minimum `12px`. Sentence case across headings, labels, and badges (no tracked uppercase labels).

## 3. Shape & Space
- **Grid:** `4px` base unit.
- **Radius:** `6px` (`--radius-ui`), `8px` (`--radius-card`), `12px` (dialogs/sheets).
- **Control heights:** `32px` (compact), `40px` (default), `44px` (touch/mobile primary targets).

## 4. Icons
- `lucide-react` only, `strokeWidth={1.5}`. No emoji in UI, emails, or logs.

## 5. Motion Tokens
- Feedback: `120ms`
- State: `200ms`
- Layout: `320ms`
- One-off SVG draw: `600ms`
- Easing: `cubic-bezier(0.2, 0.8, 0.2, 1)`
- Animate `transform`, `opacity`, and SVG `stroke-dashoffset` only; honor `prefers-reduced-motion: reduce`.
