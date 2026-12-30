# BriefReady Design System (`DESIGN.md`)

> Crafted editorial workspace for freelancers and small teams. Zero generic SaaS templates, zero neon/purple AI gradients, zero decorative clutter.

## 1. Visual Atmosphere
**Daylight Studio Alabaster + Deep Cerulean** — crisp, executive, trustworthy, and immediately legible without a walkthrough.

- Crisp white elevated cards (`#FFFFFF`) sit on a cool-neutral studio alabaster canvas (`#F4F6FA`) with subtle cerulean/sage ambient wash and a fine geometric dot grid.
- Top specular highlights (`inset 0 1px 0 rgba(255,255,255,1)`) and soft layered shadows replace flat wireframes or heavy black drop shadows.

## 2. Color Tokens
| Role | Token | Hex | Usage |
| :--- | :--- | :--- | :--- |
| Canvas | `--color-canvas` | `#F4F6FA` | Main workspace backdrop |
| Surface | `--color-surface` | `#FFFFFF` | Elevated cards, sheets, dialogs |
| Surface Warm | `--color-surface-warm` | `#F7F9FC` | Inset rows, previews, secondary pills |
| Hairline | `--color-line` | `#E2E8F0` | Primary 1px borders |
| Ink | `--color-ink` | `#101828` | Primary headings, active pills, dark controls |
| Muted Ink | `--color-ink-muted` | `#475467` | Body copy, secondary descriptions |
| Signal Brand | `--color-brand` | `#035388` | Primary CTAs, brand stamp, active focus ring |
| Confirmed | `--color-confirmed-fg` / `bg` | `#067647` / `#ECFDF3` | Verbatim-verified facts, Ready to quote |
| Unclear | `--color-unclear-fg` / `bg` | `#B54708` / `#FFFAEB` | Vague terms, needs clarification |
| Missing | `--color-missing-fg` / `bg` | `#C01048` / `#FFF1F3` | Missing decisions, Hold quote |

## 3. Typography Pairing
- **Display & Score Numerals:** `Fraunces` (optical editorial serif, weights `400–700`, tight tracking `-0.02em`)
- **UI & Body:** `Plus Jakarta Sans` (warm geometric sans, weights `400–800`)
- **Verbatim Quotes & Numeric Metrics:** `JetBrains Mono` (used strictly for pinned evidence text, timestamps, and counters)

## 4. Motion Principles & Budget
Every animation answers: *"What just happened, and what should I look at next?"*

- **Root Accessibility:** Wrap entire app in `<MotionConfig reducedMotion="user">` plus CSS `@media (prefers-reduced-motion: reduce)`.
- **GPU-Only Properties:** Animate exclusively `transform` and `opacity` (and SVG `stroke-dashoffset` / `stroke-dasharray` on dials).
- **Named Curves:**
  - `STUDIO_EASE = [0.22, 1, 0.36, 1]` (crisp architectural ease-out)
  - `SPRING_SNAPPY = { type: "spring", stiffness: 460, damping: 34, mass: 0.7 }` (shared-element sliding pills & switches)
  - `SPRING_SHEET = { type: "spring", stiffness: 360, damping: 34, mass: 0.9 }` (drawers & modals)
- **Strict Timing Budgets:**
  - Micro-feedback (press, toggle, checkbox): `120–180ms`
  - Shared-element tab pill slide (`layoutId`): spring settle `~240ms`
  - Drawer / modal enter & exit: `260–340ms`
  - Staggered card lists: `30ms` step, capped at `240ms` total delay
- **Signature Moments:**
  1. Shared-element sliding ink pill across Workspace Tabs, Audit Filters, Reply Channel/Tone/Mode switches.
  2. Animated `Fraunces` number counter + SVG segmented arc draw on `ScopeGauge` when readiness jumps (`10% → 90%`).
  3. Subtle cursor-reactive warm specular highlight on Sample Deck & Project Overview cards (`SpotlightCard`).
  4. Kinetic reviewing skeleton matching the real card layout during `/api/analyze`.
  5. Refined spruce completion ring burst the instant a brief reaches `Ready to quote` (≥90%).

## 5. Anti-Slop Guardrails
- No purple/blue gradient blobs or glowing neon borders.
- No redundant uppercase eyebrow tags above every section.
- Every interactive control defines distinct `hover`, `active` (tactile `scale-[0.98]`), `focus-visible`, and `disabled` states.
- Client-facing exports, PDFs, Email, and WhatsApp messages never expose technical or automated phrasing.
