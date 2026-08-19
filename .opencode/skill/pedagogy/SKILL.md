---
name: pedagogy
description: Evidence-based learning methods with citations — spaced repetition, retrieval practice, interleaving, elaborative interrogation, Feynman technique, desirable difficulties, dual coding, concrete examples, feedback timing. Use when building or evaluating learning content or apps to keep them method-faithful.
---

# Pedagogy

The evidence base ALTER's roles and learning apps draw on. Each method below is a proven lever; use them deliberately, not decoratively.

## The methods

- **Spaced repetition** — schedule reviews just before forgetting. Decay-based scheduling (Ebbinghaus forgetting curve; SM-2 / FSRS). *Citation: Ebbinghaus (1885); Wozniak (SM-2); Ye et al., FSRS (2023).*
- **Retrieval practice (the testing effect)** — recalling an answer strengthens memory more than re-reading. *Citation: Roediger & Karpicke (2006).*
- **Interleaving** — mix related but distinct topics instead of blocking one topic. *Citation: Rohrer & Taylor (2007).*
- **Elaborative interrogation / self-explanation** — ask "why is this true?" and explain in your own words. *Citation: Chi et al. (1994); Dunlosky et al. (2013).*
- **The Feynman technique** — explain a concept in plain language, find where you get stuck, then return to the source. *Citation: popularized by Richard Feynman; operationalizes self-explanation + gap detection.*
- **Desirable difficulties** — conditions that feel harder but improve long-term retention (generation, spacing, interleaving). *Citation: Bjork & Bjork (1992, 2011).*
- **Dual coding** — pair words with images/diagrams. *Citation: Paivio (1986).*
- **Concrete examples** — anchor abstract ideas in specific instances. *Citation: Renkl et al. (1998); Dunlosky et al. (2013).*
- **Feedback timing** — immediate corrective feedback with the correct answer and why. *Citation: Hattie & Timperley (2007).*

## Rules for building learning apps

- The scheduler must be a pure, deterministic function (no UI, no clock injected implicitly) so it is unit-testable.
- Active recall comes before reveal — never show the answer in the DOM before the learner commits.
- Feedback states a fact and a consequence, never a judgment ("Not yet — the answer is X because Y", not "Wrong!").
- Color is never the only signal; pair it with a word and a shape change.
- Respect reduced motion and keyboard-only use.
