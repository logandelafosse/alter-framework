# Template foundation + spaced-repetition app

Status: ready-for-agent

## What to build

The templates monorepo foundation: a `shared/` package (design tokens, base UI components, a framework-free FSRS/SM-2 scheduler, and a localStorage adapter) plus the first app — the spaced-repetition flashcard app. The scheduler and storage adapter are pure modules with unit tests; the app persists cards locally.

## Acceptance criteria

- [ ] The scheduler is framework-free and unit-tested for interval growth, ease adjustments, and review outcomes.
- [ ] The storage adapter unit-tests a save-then-load round-trip.
- [ ] The flashcard app typechecks and builds, and persists cards across reloads.
- [ ] `shared/` is consumable by the other apps.

## Blocked by

None - can start immediately
