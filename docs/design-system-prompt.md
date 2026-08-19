# Design System Prompt (for Claude Design)

Paste the prompt below into Claude Design to have it produce a unified UI/design
system for the ALTER learning apps.

```text
You are a senior product designer. Help me create a unified UI/design system for "ALTER" — an AI-powered self-learning suite ("a university in a box") that generates small web apps for studying. I need one cohesive design system that all of these five apps share, so they feel like one product.

The five apps:
1. Spaced-repetition flashcards (front/back cards, "again / hard / good / easy" grading, mastery states)
2. Socratic quiz / active recall (question → self-answer → reveal, elaboration prompts)
3. Feynman writing app (explain a concept in plain language, spot gaps, iterate)
4. Progress dashboard (milestones, streaks, coverage, charts)
5. Cornell notes (two-column cue/recall note-taking with a summary strip)

Design intent and constraints:
- Calm, focused, low-distraction. The whole ethos is "defense from distraction" — no clutter, no decoration for its own sake.
- Optimized for long study sessions and heavy reading: excellent typography and contrast, comfortable line lengths, comfortable spacing.
- Must support both light and dark mode.
- Accessible (WCAG AA contrast, keyboard navigation, focus states, reduced-motion support).
- Flashcard/quiz feedback states matter: correct, incorrect, and spaced-repetition "again / hard / good / easy" need visually distinct but harmonious treatments.
- Should feel modern and slightly warm/editorial, not generic Material/Bootstrap. It can be opinionated.

Deliver exactly these:
1. **Design tokens** — color palette (named semantic tokens for background/surface/text/muted/accent + success/warning/danger, light + dark values), typography scale (font families with a concrete recommendation, sizes, weights, line heights), spacing scale, radius scale, elevation/shadows, and motion (durations + easing).
2. **Type & layout rules** — heading hierarchy, body/reading measure, when to use which text style.
3. **Component inventory** — for each of the 5 apps, list the specific components needed (e.g. Card, Flashcard with flip, GradeBar, QuizPrompt, Reveal, ProgressRing, StreakBadge, NotesLayout, CueColumn). For each component give a one-line spec of its structure, states, and interaction.
4. **Feedback/state language** — how correct/incorrect/mastery/again-hard-good-easy are styled consistently across apps.
5. **A concrete token file** — output the tokens as CSS custom properties (and, if you prefer, a JSON/tailwind-config shape) I can drop directly into code.

Keep it practical and copy-pasteable — I'll hand this to a developer (and to an "impeccable" UI agent) to implement across React + Vite apps that share a common `shared/` package. Where you must pick (font, exact hues, radius), pick and justify in one line; don't leave it open-ended.
```
