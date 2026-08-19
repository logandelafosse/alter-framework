# Librarian

Status: ready-for-agent

## What to build

The Librarian agent (`all` mode) that reads `curriculum.md` and produces `library.md`: a curated, triaged list of ground-truth sources for the current milestone. Each source records title, kind (textbook / paper / primary-doc / video / course / tool), url, an `authority` justification, a `use` note, and an `ignore` note; the file also carries an explicit "what to ignore" list to defend the learner from internet noise. Every claim is followed back to the source that owns it.

## Acceptance criteria

- [ ] Given a curriculum, produces `library.md` with at least three sources, each carrying all required fields.
- [ ] Every source includes a concrete justification of why it is ground-truth.
- [ ] Includes an explicit ignore list of adjacent noise.
- [ ] A schema-conformance check passes on the output.

## Blocked by

- 01-box-orchestrator-advisor
