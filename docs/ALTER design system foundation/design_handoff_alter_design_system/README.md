# Handoff: ALTER design system (shared/ foundation for five study apps)

## Overview

ALTER is an AI self-learning suite ("a university in a box") that generates small study web apps. This bundle defines **one visual language** shared by five React + Vite apps so they read as one product:

1. `spaced-repetition` — flashcards, again/hard/good/easy grading, mastery states
2. `socratic-quiz` — question → self-answer → reveal → elaboration
3. `feynman` — explain in plain language, spot gaps, iterate
4. `progress-dashboard` — milestones, streaks, coverage, charts
5. `cornell-notes` — cue/recall two-column notes + summary strip

Source repo: `logandelafosse/alter-framework` (`main`). At the time of this handoff `templates/` did not exist yet, so this is greenfield — nothing upstream was recreated. Target layout, per `.scratch/alter/spec.md`: an npm-workspaces monorepo under `templates/` with a `shared/` package (tokens, base UI, framework-free FSRS/SM-2 scheduler, localStorage adapter) consumed by the five apps.

## About the design files

The files in this bundle are **design references created in HTML** — a prototype showing the intended look and behavior. They are **not** production code to copy.

The one exception is `alter-tokens.css`: that file **is** production-ready and should be dropped in as-is at `templates/shared/src/styles/tokens.css`. Everything else (`ALTER Design System.dc.html`, `support.js`) is a reference rendering — recreate the components in React using the codebase's own patterns.

Import the token file exactly once at app root; every app then styles from `var(--*)` only. No app should ship its own global CSS, its own reset, or a raw hex value.

## Fidelity

**High fidelity.** Colors, type, spacing, radii, shadows, motion, and state treatments are final and should be matched exactly. The live component mocks inside the reference page (flashcard, quiz reveal, Feynman editor, dashboard cards, Cornell layout) are representative compositions — match their styling precisely; final content and data wiring are the developer's.

## How to read the reference page

`ALTER Design System.dc.html` opens directly in a browser. Six sections:

- **01 Tokens** — every color, spacing, radius, elevation, motion token rendered
- **02 Type & layout** — the type specimen and the rules
- **03 Feedback language** — correct / not-yet / elaborate, live GradeBar, mastery states
- **04 Component inventory** — per app: a live mock + a one-line spec per component
- **05 App chrome** — top bar, app rail, focus mode, keyboard map
- **06 Token file** — an excerpt of `alter-tokens.css`

Header controls toggle dark/light and compact/balanced/generous — both are real token modes, not a demo affordance.

---

## Design tokens

Full values live in `alter-tokens.css`. Summary:

### Type

| Role | Family | Size / line-height | Weight |
|---|---|---|---|
| Eyebrow | DM Sans | 11px / 1.25, `0.18em`, uppercase | 600 |
| H1 | **DM Sans** | 44 / 1.1, `-0.02em` | 800 |
| H2 | Source Serif 4 | 32 / 1.25 | 600 |
| H3 | Source Serif 4 | 24 / 1.25 | 600 |
| H4 | DM Sans | 20 / 1.25 | 700 |
| Reading | Source Serif 4 | 17 / 1.7 (`--read-fs`) | 400 |
| Body / UI | DM Sans | 15 / 1.55 | 400 |
| Meta | DM Sans | 13 / 1.55, `--fg-3` | 400 |
| Mono | system mono | 13 | 400 |

Families: `--font-serif: 'Source Serif 4', Georgia, serif` · `--font-sans: 'DM Sans', system-ui, sans-serif`. Loaded via Google Fonts `@import` in the token file; self-host if you need offline builds.

**Rule: serif reads, sans acts.** Anything the learner thinks about (card faces, quiz prompts, answers, notes, explanations) is Source Serif. Anything they click (buttons, labels, inputs, nav, meta) is DM Sans. H1 is the deliberate exception — DM Sans 800, poster-like, once per screen. Sentence case everywhere; no ALL CAPS except the 11px eyebrow.

### Color — dark (default)

| Token | Value | Use |
|---|---|---|
| `--base` | `#15130F` | page |
| `--surface` | `#1E1B16` | cards, panels |
| `--elevated` | `#272319` | popovers, modals, active rows, card faces |
| `--sunken` | `#100E0B` | inputs, textareas, wells, code |
| `--fg-1` | `#F4F0E6` | primary text (14.2:1 on base) |
| `--fg-2` | `rgba(244,240,230,.74)` | body prose (9.4:1) |
| `--fg-3` | `rgba(244,240,230,.52)` | meta (5.1:1 — smallest AA text) |
| `--fg-4` | `rgba(244,240,230,.30)` | decorative only, never text |
| `--line-1` / `--line-2` / `--line-accent` | `.09` / `.18` ivory / `rgba(230,180,34,.34)` | rests / dividers+inputs / hover+active |
| `--accent` / `--accent-hover` / `--accent-muted` | `#E6B422` / `#F2C744` / `rgba(230,180,34,.14)` | the single bright surface |
| `--success` `--warning` `--danger` `--info` | `#4FB37A` `#E6B422` `#E05563` `#6E93E0` | status |

### Color — light (`<html data-mode="light">`)

`--base #F4F0E6` · `--surface #FFFFFF` · `--elevated #FFFCF4` · `--sunken #EAE4D4` · `--fg-1 #15130F` (15.4:1) · `--fg-2 #4A443A` (7.9:1) · `--fg-3 rgba(21,19,15,.58)` (4.8:1) · `--accent #B8870B` / hover `#8F6800` · `--success #1F7A4C` · `--warning #A2670A` · `--danger #B3202F` · `--info #2F53A8`. Shadows are re-declared lighter in this block.

Warm ink rather than blue-black, ivory paper rather than pure white — both chosen to reduce glare across hour-long sessions.

### Feedback & grades

| Token | Dark | Light |
|---|---|---|
| `--correct` / `--correct-bg` | `#4FB37A` / 12% | `#1F7A4C` / 10% |
| `--incorrect` / `--incorrect-bg` | `#E05563` / 12% | `#B3202F` / 9% |
| `--grade-again` | `#E05563` | `#B3202F` |
| `--grade-hard` | `#E08A3C` | `#A2670A` |
| `--grade-good` | `#4FB37A` | `#1F7A4C` |
| `--grade-easy` | `#5FB6C4` | `#276E7A` |
| `--mastery-new` | 30% ivory (hollow ring) | 24% ink |
| `--mastery-learning` | `#E08A3C` | `#A2670A` |
| `--mastery-review` | `#E6B422` | `#B8870B` |
| `--mastery-mastered` | `#4FB37A` | `#1F7A4C` |

Each grade also has a `-bg` variant at 9–12% alpha.

### Spacing, radius, elevation, motion, layout

- Spacing (4px base): `--s-1 4` `--s-2 8` `--s-3 12` `--s-4 16` `--s-5 24` `--s-6 32` `--s-7 48` `--s-8 64` `--s-9 96`. Card padding `--s-5`, section rhythm `--s-9`.
- Radius: `--r-xs 4` `--r-sm 8` `--r-md 10` (buttons) `--r-lg 14` (cards) `--r-xl 20` (modals, flashcards) `--r-full 999`.
- Elevation: `--shadow-sm/md/lg`, all low and diffuse. **Borders carry hierarchy; shadows only mean "floating above the page"** (popover, modal, dragged card). Never a hard drop shadow on a resting card.
- Motion: `--dur-fast 120ms` (hover, focus, chips) · `--dur-base 200ms` (reveal, popover) · `--dur-slow 360ms` (card flip, route) · `--ease cubic-bezier(.2,.7,.2,1)`. One entrance only: `alter-fade-up` (12px, 400ms). No springs, no parallax, no confetti.
- Layout: `--max-read 68ch` · `--max-app 1200px` · `--header-h 68px` · `--rail-w 236px`.
- Density (`<html data-density>`): `compact` / `balanced` (default) / `generous` remap `--row-y`, `--card-p`, `--read-fs` only. Nothing else moves.

---

## Feedback / state language

One treatment, used identically in all five apps:

**StateNote** = 1px `--line-1` border + **2px left edge** in the state color + a 12%-alpha wash (`--*-bg`) + one line of copy in `--fg-1` + a 13px `--ls-caps` label in the state color. `--r-md`.

- **Correct** → `--correct`. Copy states the fact and the consequence: "That matches the source. Next interval: 6 days."
- **Not yet** → `--incorrect`. Never "Wrong!". Says what's missing and where to look.
- **Elaborate** → `--info`, on `--surface` (no wash). Quotes the learner's own words back as a question.

**Color is never the only signal.** Every state also carries a word and a shape change (filled vs. hollow dot, underline vs. fill) so it survives color blindness and grayscale.

**GradeBar** — four equal-width buttons, equal weight, minimum 44px tall, each showing its predicted interval and keyboard digit (1–4). Disabled until reveal. Selected = `--grade-*-bg` fill + 1px `--grade-*` border + `--grade-*` label. Only a `scale(0.97)` press animates. The design must never nudge the learner toward "Good".

**Mastery** — 10px dot, differentiated by saturation not hue, so progress reads as "filling in": new (hollow 1.5px ring) → learning → review → mastered (dot + 3px `--grade-good-bg` halo). Tooltip gives interval and ease.

**Gap chips (Feynman)** — pill, 13px: jargon = `--danger` border + `--incorrect-bg`; unexplained = `--warning` dot on `--surface`; closed = `--correct` border + `--correct-bg`.

---

## Shared components (`shared/`)

`Button` (primary = gold `linear-gradient(135deg, var(--accent), var(--accent-hover))` on `--fg-on-accent`, `--r-md`, gold glow `0 4px 20px var(--accent-muted)`; secondary = 1px `--line-2`, transparent; ghost = text only) · `Card` · `Chip` · `Field` · `Textarea` (serif, on `--sunken`) · `Dialog` (`--elevated`, `--r-xl`, `--shadow-lg`, `rgba(base,.85)` overlay) · `Popover` · `Toolbar` · `EmptyState` · `KeyHint` (mono 11px in a 1px `--line-2` box) · `StateNote` · `GradeBar` · `MasteryDot` · `AppShell` = `TopBar` + `AppRail` + `FocusShell`.

### Chrome

- **TopBar** — 68px, `--surface`, 1px `--line-1` bottom. Holds only: ALTER wordmark (DM Sans 800), course name, "n due · week x of y", a 120×2px progress rail, mode toggle. Nothing else — no notifications, no badges, no upsells.
- **AppRail** — 236px, 1px `--line-1` right. Five rows; due counts in `--accent`. Active row = `--elevated` + `--r-md` + 600 weight.
- **FocusShell** — `F` hides rail and top bar; only card + prompt + GradeBar centred on `--base`; progress becomes a 2px hairline at the top of the viewport; `Escape` restores. **This is the mode the product is designed around** — everything else is scaffolding to reach it.
- Keyboard map: `Space` reveal · `1–4` grade · `F` focus · `⌘K` switch app · `⌘⇧L` mode · `⌘↵` commit/reveal · `⌘⇧C` add cue (Cornell).

---

## Per-app components

### 1. spaced-repetition
- **Flashcard** — front/back on a 360ms Y-flip (`transform-style: preserve-3d`, faces `backface-visibility: hidden`); cross-fade instead under reduced-motion. `--elevated`, `--r-xl`, `--shadow-md`; back gets a `--line-accent` border. States idle · revealed · graded. Space or click flips; focus ring wraps the whole card; card is `role="button" tabindex="0"`.
- **GradeBar** — shared; disabled until reveal; emits a scheduler grade 1–4.
- **DeckHeader** — deck name + "7 of 21" + 2px `--sunken` rail with `--accent` fill. No animation on advance.
- **MasteryDot** — shared.
- **CardEditor** — two stacked serif textareas (front/back) + source field; clean · dirty · saved; `⌘↵` saves and adds another.
- **SessionSummary** — counts per grade, time, next due date, single "Done" primary.

### 2. socratic-quiz
- **QuizPrompt** — serif H3 question + eyebrow ("Question 3 of 8 · elaborative interrogation"). unanswered · answered · revealed. **The answer must not be in the DOM before reveal.**
- **AnswerField** — auto-growing serif textarea on `--sunken`, 1px `--line-2`, `--r-md`; placeholder is a prompt, not "Type here"; `⌘↵` commits, locks, reveals.
- **Reveal** — collapsed → expanded opacity + max-height at 200ms; contains model answer (correct StateNote) + self-assessment; one-way per question.
- **ElaborationPrompt** — info StateNote quoting the learner back; appears only after reveal; skippable.
- **SelfAssess** — "Missed it / partly / got it" mapped onto grade colors and the scheduler.
- **SourceCite** — 13px `--fg-3` line tying the answer to a `library.md` source; hover shows the authority note.

### 3. feynman
- **ExplainEditor** — full-width serif surface on `--sunken`, 68ch measure, no toolbar. empty · writing · analysed. Autosave debounced 800ms.
- **GapChip** — one gap per pill (jargon / unexplained / closed); click scrolls to and highlights the span.
- **JargonMark** — inline `<mark>` with the state wash and a 2px `inset 0 -2px 0` underline — underline, not fill, so reading rhythm survives.
- **PlainnessMeter** — quiet meta row: "184 words · grade 9.1 · 3 jargon terms". Numbers only; no gauge, no score out of 100.
- **DraftHistory** — drafts 1..n with dates; selecting shows read-only + "restore" secondary.
- **IterateBar** — sticky footer: "Check for gaps" primary + "Start draft 3" secondary; disabled under 30 words.

### 4. progress-dashboard
- **ProgressRing** — 72px SVG, r=30, 6px stroke, `--sunken` track + `--accent` arc, round cap, `rotate(-90)`; animates `stroke-dashoffset` once on mount (skipped under reduced-motion). Centre label is a DM Sans 700 number.
- **StreakBadge** — DM Sans 800 count + 7 × 12px squares, 3px gap, 2px radius: `--accent` done · `--accent-muted` partial · `--sunken` missed. No flames, no "don't break it!".
- **ReviewChart** — **Recharts** `AreaChart` of reviews/day: stroke `--accent` 2px, fill `--accent-muted`, axis text `--fg-3` 13px, grid `--line-1`, **no legend**, tooltip on `--elevated` with `--r-md` + `--shadow-md`. States loading (skeleton rail) · empty · loaded. Read CSS vars via `getComputedStyle` (or a `useTokens()` hook) so mode switches repaint.
- **MilestoneList** — rows of MasteryDot + verifiable outcome + status; done rows `--fg-2`, in-progress `--fg-1` with `--accent` status, queued `--fg-3`. Reads `progress.md`.
- **CoverageGrid** — one 12px cell per curriculum topic, filled by mastery color; hover names topic + due count.
- **StatCard** — eyebrow + one big DM Sans number + one meta line. Max four per screen.

### 5. cornell-notes
- **NotesLayout** — CSS grid `minmax(140px,0.42fr) minmax(0,1fr)` with a `--line-2` rule between; stacks to cue-above-notes under 720px; SummaryStrip always last.
- **CueColumn** — `--sunken` well of DM Sans 600 cues, each anchored to a note block. empty · aligned · orphaned (dashed `--line-2`). `⌘⇧C` adds one from selection.
- **NoteBlock** — serif reading block, contenteditable. idle · editing · linked-to-cue (its cue highlights on hover).
- **SummaryStrip** — full-width `--elevated` band, 1px `--line-2` top, accent eyebrow "Summary — in your own words". unwritten (prompt copy) · written. 280-char soft cap shown as a count only.
- **RecallMode** — masks the notes column so only cues show; toggle in the toolbar; reveals per block on click. The bridge into the quiz app.
- **ExportBar** — "Send cues to flashcards" + "Copy as markdown", secondary buttons, bottom-right, never icon-only.

---

## Interactions & behavior

- Hover: cards shift `--line-1` → `--line-accent` and pick up `--shadow-md`; links `--accent` → `--accent-hover`; all at `--dur-fast`.
- Press: primary button `scale(0.97)`. Nothing else scales.
- Focus: a single global treatment in the token file — `:focus-visible { outline: 2px solid var(--focus-ring); outline-offset: 2px }`. Keyboard-only. Do not remove or override it per component.
- Reveal/expand: opacity + max-height at `--dur-base`.
- Entrance: `alter-fade-up` on section/route mount, staggered 100/200/300ms at most.
- Reduced motion: the token file already collapses all animation and transition to 1ms under `prefers-reduced-motion`. The card flip must additionally degrade to a cross-fade, and ProgressRing must render at its final offset without animating.
- Responsive: below 900px the AppRail collapses to a `⌘K`-only launcher; below 720px NotesLayout stacks and the dashboard grid goes single-column. Study surfaces stay centred and keep the 68ch measure.

## State management

- `mode: 'dark' | 'light'` and `density: 'compact' | 'balanced' | 'generous'` — persist in localStorage, apply as `data-mode` / `data-density` on `<html>`, default `dark` / `balanced`, seed from `prefers-color-scheme` on first run.
- Per study session: `queue`, `index`, `revealed`, `grade`, `startedAt`, plus per-card scheduler state (interval, ease, due, reps, lapses).
- Feynman: `drafts[]`, `activeDraft`, `gaps[]`. Cornell: `cues[]`, `blocks[]`, `cueLinks`, `summary`, `recallMode`.
- Persistence is localStorage via the `shared/` storage adapter (v1, no backend), unit-tested for save→load round-trips. The scheduler (FSRS/SM-2) is a pure framework-free module, unit-tested for interval growth, ease adjustment, and review outcomes.

## Assets

None. No images, no icon files, no logos. Where an icon is needed use **Lucide** (24×24, 1.5–2px stroke, round caps, `currentColor`); icon + label pair uses an 8px gap; standalone icon buttons get a 36–44px tap surface. No emoji anywhere. Fonts come from Google Fonts via the `@import` at the top of the token file.

## Files in this bundle

| File | What it is |
|---|---|
| `alter-tokens.css` | **Production.** Drop at `templates/shared/src/styles/tokens.css`. Tokens, reset, focus treatment, reduced-motion block, density modes, both color modes. |
| `ALTER Design System.dc.html` | Design reference. Opens in a browser; the whole living system with live component mocks. |
| `support.js` | Runtime needed only to view the reference page. Not for production. |
