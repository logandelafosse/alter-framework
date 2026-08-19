# Learning-app builder + /build-learning-app

Status: ready-for-agent

## What to build

The learning-app builder (a `subagent`) plus the `/build-learning-app <method>` command. Given a pedagogical method, it scaffolds a new runnable app by parametrizing the matching template, delegating code quality to coding-specialist conventions (TDD) and UI polish to the impeccable skill, and referencing the pedagogy skill for method fidelity.

## Acceptance criteria

- [ ] `/build-learning-app <method>` scaffolds a runnable app from the matching template.
- [ ] The builder is a subagent and references the pedagogy and impeccable skills.
- [ ] The scaffolded app typechecks and builds.

## Blocked by

- 09-template-foundation-spaced-repetition
