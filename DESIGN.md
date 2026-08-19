---
name: ALTER
description: A university in a box — calm, editorial study tools for self-directed learning.
colors:
  primary: "#E6B422"
  primary-hover: "#F2C744"
  primary-muted: "rgba(230, 180, 34, 0.14)"
  base: "#15130F"
  surface: "#1E1B16"
  elevated: "#272319"
  sunken: "#100E0B"
  text-primary: "#F4F0E6"
  text-secondary: "rgba(244, 240, 230, 0.74)"
  text-tertiary: "rgba(244, 240, 230, 0.52)"
  success: "#4FB37A"
  warning: "#E6B422"
  danger: "#E05563"
  info: "#6E93E0"
  grade-again: "#E05563"
  grade-hard: "#E08A3C"
  grade-good: "#4FB37A"
  grade-easy: "#5FB6C4"
typography:
  display:
    fontFamily: "'DM Sans', system-ui, sans-serif"
    fontSize: "44px"
    fontWeight: 800
    lineHeight: 1.1
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "'Source Serif 4', Georgia, serif"
    fontSize: "32px"
    fontWeight: 600
    lineHeight: 1.25
  title:
    fontFamily: "'Source Serif 4', Georgia, serif"
    fontSize: "24px"
    fontWeight: 600
    lineHeight: 1.25
  reading:
    fontFamily: "'Source Serif 4', Georgia, serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.7
  body:
    fontFamily: "'DM Sans', system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "'DM Sans', system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.55
  eyebrow:
    fontFamily: "'DM Sans', system-ui, sans-serif"
    fontSize: "11px"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "0.18em"
rounded:
  xs: "4px"
  sm: "8px"
  md: "10px"
  lg: "14px"
  xl: "20px"
  full: "999px"
spacing:
  s-1: "4px"
  s-2: "8px"
  s-3: "12px"
  s-4: "16px"
  s-5: "24px"
  s-6: "32px"
  s-7: "48px"
  s-8: "64px"
  s-9: "96px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.base}"
    rounded: "{rounded.md}"
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.text-primary}"
    rounded: "{rounded.md}"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.primary}"
    rounded: "{rounded.md}"
  card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.lg}"
  chip:
    backgroundColor: "transparent"
    textColor: "{colors.text-primary}"
    rounded: "{rounded.full}"
  input:
    backgroundColor: "{colors.sunken}"
    textColor: "{colors.text-primary}"
    rounded: "{rounded.md}"
---

# Design System: ALTER

## Overview

**Creative North Star: "The Scholar's Desk"**

A warm, focused place of study: ink, paper, and one brass lamp. ALTER is an AI self-learning suite, and its interface should feel like the desk of a serious but unhurried student — nothing to click except the next real step, nothing to read except the material. Warm ink on ivory paper, one gold accent, serif for what you read, sans for what you act on.

The system is optimized for long, focused sessions: low glare, comfortable measure, generous but disciplined spacing, and a dark mode as the default so the screen never shouts. It is editorial rather than app-store; the typography carries the personality, and chrome recedes. Distraction is the enemy, so visual noise — badges, upsells, decoration, motion for its own sake — is absent by policy.

**Key Characteristics:**
- Warm, editorial, scholarly; calm and low-distraction.
- Dark (warm ink) is the default; light (ivory paper) is an equal, not a fallback.
- One gold accent that always means "the next action."
- Serif for reading, sans for acting; sentence case everywhere.
- Borders carry hierarchy; shadows mean only "floating."

## Colors

The palette is warm, not cool: ink that leans brown-black rather than blue-black, paper that leans ivory rather than pure white, and a single brass-gold accent. Both modes share the same roles; light mode darkens the accent to hold contrast on paper.

### Primary
- **Warm Gold** (#E6B422): the single bright surface. Used for the primary button, the active progress fill, due counts, and focus states. Its rarity is the point — it always means "the next action." Hover brightens to **Gold Bright** (#F2C744); **Gold Wash** (rgba(230,180,34,0.14)) is its quiet background tint.

### Neutral
- **Warm Ink** (#15130F): the dark-mode page background; also the light-mode primary text color.
- **Ivory Paper** (#F4F0E6): the light-mode page background; also the dark-mode primary text color.
- **Surface** (#1E1B16): cards and panels.
- **Elevated** (#272319): popovers, modals, active rows, card faces.
- **Sunken** (#100E0B): wells, inputs, textareas, code.
- **Text Primary** (#F4F0E6 / 14.2:1 on base), **Text Secondary** (74% / 9.4:1), **Text Tertiary** (52% / 5.1:1 — the smallest AA text).
- **Lines**: `--line-1` (9%) for rests, `--line-2` (18%) for dividers and inputs, `--line-accent` for hover and active.

### Status
- **Success** (#4FB37A) · **Warning** (#E6B422) · **Danger** (#E05563) · **Info** (#6E93E0).

### Grades & Mastery
- **Again** (#E05563) · **Hard** (#E08A3C) · **Good** (#4FB37A) · **Easy** (#5FB6C4) — a single hue-walk from red to teal so the four buttons read as one scale. Mastery uses saturation, not hue, so progress reads as "filling in."

### Named Rules
**The One Bright Surface Rule.** Gold is the only saturated, always-on color in the product. If two things on a screen are gold and bright, one of them shouldn't be there.
**The Warm Ink, Ivory Paper Rule.** Never pure black, never pure white. Ink is `#15130F` (warm near-black); paper is `#F4F0E6` (warm near-white). This is what makes hour-long sessions not glare.

## Typography

**Display Font:** DM Sans (system-ui, sans-serif fallback)
**Body / Reading Font:** Source Serif 4 (Georgia, serif fallback)
**Label / Mono Font:** DM Sans for labels; system mono for code and keyboard hints.

**Character:** A calm editorial pairing — a warm, screen-optimized serif for comprehension and a neutral, no-personality sans for interface.

### Hierarchy
- **Display** (DM Sans 800, 44px / 1.1, -0.02em): the one poster-like heading per screen. The deliberate exception to the serif rule.
- **Headline** (Source Serif 4 600, 32px / 1.25): section headings.
- **Title** (Source Serif 4 600, 24px / 1.25): card and question titles.
- **Reading** (Source Serif 4 400, 17px / 1.7): card faces, quiz prompts, answers, notes, explanations. The `--read-fs` token; 68ch measure.
- **Body** (DM Sans 400, 15px / 1.55): buttons, form text, UI copy.
- **Label** (DM Sans 400, 13px / 1.55): meta, timestamps, chip labels.
- **Eyebrow** (DM Sans 600, 11px / 1.25, 0.18em, uppercase): the only ALL-CAPS in the system.

### Named Rules
**The Serif Reads, Sans Acts Rule.** Anything the learner *thinks about* — card faces, prompts, answers, notes, explanations — is Source Serif. Anything they *click* — buttons, labels, inputs, nav, meta — is DM Sans.

## Layout

- **Measure & width:** reading content caps at `--max-read 68ch`; the app shell caps at `--max-app 1200px`. Study surfaces stay centered and keep the 68ch measure at every breakpoint.
- **Chrome:** `--header-h 68px` top bar; `--rail-w 236px` app rail.
- **Rhythm:** 4px base spacing scale (`--s-1` 4px → `--s-9` 96px). Card padding `--s-5` (24px); section rhythm `--s-9` (96px). More space above a heading than below it.
- **Density:** `compact` / `balanced` (default) / `generous` remap only `--row-y`, `--card-p`, and `--read-fs`. Nothing else moves.
- **Responsive:** below 900px the AppRail collapses to a command launcher; below 720px the Cornell notes stack and the dashboard grid goes single-column.

## Elevation & Depth

This is a layered, border-driven system. Depth is conveyed by tonal layering (base → surface → elevated → sunken) and hairline borders, not by drop shadows. Shadows exist only to say "this is floating above the page."

### Shadow Vocabulary
- **Shadow Small** (`0 1px 2px rgba(10,9,7,0.16)`): hover lift on cards and rows.
- **Shadow Medium** (`0 2px 10px rgba(10,9,7,0.22)`): card faces, popped surfaces.
- **Shadow Large** (`0 10px 32px rgba(10,9,7,0.38)`): modals, dialogs, a dragged card.

### Named Rules
**The Borders Carry Hierarchy Rule.** Resting cards use `--line-1` borders, not shadows. A hard drop shadow on a resting card is a bug. Shadows appear only as a response to state (hover, elevation, focus).

## Shapes

Soft but editorial: corners that feel calm without going "app-store bubbly." Buttons use a 10px radius, cards 14px, modals and flashcards 20px. Chips are fully rounded pills. Borders are 1px hairlines (2px only for the StateNote's left edge and the progress hairline). The recurring silhouette is a low, wide card with a hairline border.

## Components

### Buttons
- **Shape:** 10px radius (`--r-md`).
- **Primary:** warm-gold gradient (`linear-gradient(135deg, var(--accent), var(--accent-hover))`), text on `--fg-on-accent`, with a gold glow (`0 4px 20px var(--accent-muted)`). The one place gold is fully filled.
- **Secondary:** transparent, 1px `--line-2` border, `--fg-1` text.
- **Ghost:** text only, `--accent` color, no border.
- **Hover / Focus:** single global focus ring (`2px solid var(--focus-ring)`, 2px offset, keyboard-only). Press: primary scales to 0.97 — nothing else scales.

### Chips
- **Style:** pill, 13px, 1px border. Gap chips (Feynman) use the state wash: jargon = `--danger` border on `--incorrect-bg`; unexplained = `--warning` dot; closed = `--correct` border on `--correct-bg`.

### Cards / Containers
- **Corner Style:** 14px (`--r-lg`).
- **Background:** `--surface`, with `--elevated` for active rows and card faces.
- **Border:** 1px `--line-1`, shifting to `--line-accent` on hover.
- **Internal Padding:** `--s-5` (24px).

### Inputs / Fields
- **Style:** `--sunken` background, 1px `--line-2` border, 10px radius, serif for textareas.
- **Focus:** the single global focus ring.
- **Error / Disabled:** errors use the StateNote treatment (below), never a bare red border.

### Navigation
- **TopBar:** 68px, `--surface`, 1px `--line-1` bottom border. Holds only the ALTER wordmark, course name, a due-count/milestone line, a 120×2px progress rail, and the mode toggle — no notifications, badges, or upsells.
- **AppRail:** 236px, 1px `--line-1` right border, five rows with due counts in gold; active row is `--elevated` with 10px radius and 600 weight.
- **FocusShell:** the product's center. `F` hides chrome; only the card, prompt, and GradeBar remain centered; progress becomes a 2px hairline. `Escape` restores.

### StateNote
- **Shape:** 1px `--line-1` border + a 2px left edge in the state color + a 12% state wash + one line of `--fg-1` copy + a 13px caps label in the state color, 10px radius. Correct / Not-yet / Elaborate variants; the canonical feedback treatment across all five apps.

### GradeBar
- **Shape:** four equal-width buttons, 44px min height, each showing its predicted interval and keyboard digit (1–4). Disabled until reveal. Selected = state wash + 1px state border + state label.

### MasteryDot
- **Shape:** 10px dot, differentiated by saturation. New (hollow ring) → learning → review → mastered (dot + halo). Tooltip carries interval and ease.

### AppShell
- `TopBar` + `AppRail` + `FocusShell`; the shared frame every app lives inside.

## Do's and Don'ts

### Do:
- **Do** style everything from `var(--*)`; no raw hex values in app code.
- **Do** use Source Serif for anything read, DM Sans for anything clicked.
- **Do** keep gold rare — it marks the next action.
- **Do** signal every state with color + a word + a shape change (color is never the only signal).
- **Do** keep the 68ch reading measure and the single global focus ring.
- **Do** degrade the card flip to a cross-fade and freeze the ProgressRing under `prefers-reduced-motion`.
- **Do** use Lucide icons (24×24, 1.5–2px stroke, `currentColor`) — no emoji.

### Don't:
- **Don't** put a hard drop shadow on a resting card.
- **Don't** use ALL CAPS except the 11px eyebrow.
- **Don't** nudge the learner toward "Good" — the four grade buttons are equal.
- **Don't** say "Wrong!" — say "Not yet," with what's missing and where to look.
- **Don't** add notifications, badges, upsells, or motion for its own sake.
- **Don't** use springs, parallax, or confetti.
- **Don't** split the token file — it's imported once at app root.
