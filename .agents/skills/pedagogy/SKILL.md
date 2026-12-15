---
name: pedagogy
description: Evidence-based learning methods with citations — spaced repetition, retrieval practice, interleaving, elaborative interrogation, Feynman technique, desirable difficulties, dual coding, concrete examples, feedback timing, generation and pretesting, productive failure, contingent help, calibration and illusions of knowing, varied practice and transfer, expertise reversal. Use when building or evaluating learning content or apps to keep them method-faithful.
---

# Pedagogy

The evidence base ALTER's roles and learning apps draw on. Each method below is a proven lever; use them deliberately, not decoratively.

## The framework principle

ALTER handles the work around learning (finding sources, planning, scheduling, bookkeeping) and never the learning itself.

- **Explanations are easy.** One reasoning step at a time, each landing as obviously true.
- **Retrieval and production are effortful.** The learner recalls, predicts and produces; recall should succeed, but only with effort.
- **How much is left to the learner grows with expertise.** Novices get worked examples and small steps; experts get problems and less help (see expertise reversal below).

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
- **Generation and pretesting** — attempt an answer before being taught it. A failed attempt still makes the later lesson stick better than the same time spent studying. *Citation: Kornell, Hays & Bjork (2009); Richland, Kornell & Kao (2009).*
- **Question generation** — writing your own questions that probe how and why an idea works improves comprehension more than answering given questions. A question that would catch someone who only memorized the idea needs analysis to write. *Citation: King (1992).*
- **Productive failure** — let the learner try to solve a problem before the canonical method is taught, then consolidate. *Citation: Kapur (2008).*
- **Contingent help (least help first)** — give the smallest hint that might work; give more only after the learner fails, and less again after they succeed. *Citation: Wood, Bruner & Ross (1976); Wood & Middleton (1975).*
- **Calibration and illusions of knowing** — learners judge their own knowledge badly, usually too high, and stop studying too early. Ask for a confidence rating, then compare it with the result. *Citation: Koriat & Bjork (2005); Dunlosky & Rawson (2012).*
- **Hypercorrection** — errors made with high confidence are corrected more readily than low-confidence ones, so bring them back soon. The "expectation failure" moment: the learner was sure, and was wrong. *Citation: Butterfield & Metcalfe (2001).*
- **Varied practice and transfer** — practice the same idea across varied cases and contexts, and compare cases, so it carries over to new ones. *Citation: Kerr & Booth (1978); Gick & Holyoak (1983).*
- **Bloom's taxonomy (revised)** — name the level of mastery, not only the topic: remember, understand, apply, analyze, evaluate, create. Learners overestimate their level, typically by mistaking understanding a worked solution for being able to produce one. *Citation: Bloom (1956); Anderson & Krathwohl (2001).*
- **Expertise reversal** — methods that help novices, such as worked examples and full guidance, stop helping or hurt as expertise grows. Fade support as the learner improves. *Citation: Kalyuga, Ayres, Chandler & Sweller (2003).*

## Rules for building learning apps

- The scheduler must be a pure, deterministic function (no UI, no clock injected implicitly) so it is unit-testable.
- Active recall comes before reveal — never show the answer in the DOM before the learner commits.
- Every recall prompt collects a line of the learner's thinking and a confidence rating before revealing the answer.
- Feedback states a fact and a consequence, never a judgment ("Not yet — the answer is X because Y", not "Wrong!").
- Color is never the only signal; pair it with a word and a shape change.
- Respect reduced motion and keyboard-only use.
