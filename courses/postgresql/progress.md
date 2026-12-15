---
topic: postgresql
started: 2026-12-10
---

## Milestones

- [ ] Week 0 (2026-12-10) — The SQL the ORM sent. Level: understand. Done when: On a local Postgres, you have run one logged ORM statement in psql and labeled its tables, columns, primary or foreign keys, and WHERE clause in a short note.
- [ ] Week 1 (2026-12-17) — What the query asks for. Level: apply. Done when: You rewrite one ORM read as SQL and state, in rows, what it asks Postgres to return, filter, and join, including whether a second query would have been an N+1.
- [ ] Week 2 (2026-12-24) — Query to plan. Level: understand. Done when: For one statement, you point at the top plan node, name its child, and say which numbers are estimates and which are measurements from EXPLAIN (ANALYZE, BUFFERS).
- [ ] Week 3 (2026-12-31) — Read a bad plan. Level: analyze. Done when: For a planted slow query, you write five sentences naming the expensive node, the estimated versus actual rows, and whether buffers were hits or reads.
- [ ] Week 4 (2027-01-07) — The btree that changes the plan. Level: apply. Done when: You add one btree index, re-run EXPLAIN (ANALYZE, BUFFERS), and state which node changed and why the planner can use that index.
- [ ] Week 5 (2027-01-14) — The transaction the app left open. Level: apply. Done when: From two psql sessions, you show an uncommitted update still invisible to the other session, and you identify an idle-in-transaction session in pg_stat_activity.
- [ ] Week 6 (2027-01-21) — Who is waiting on whose lock. Level: analyze. Done when: You reproduce one lock wait and name the blocker session and the waiter session from pg_stat_activity.
- [ ] Week 7 (2027-01-28) — The connection a slow query keeps. Level: analyze. Done when: From a pg_stat_activity snapshot, you count active, idle, and idle-in-transaction sessions, and you state how one slow query in a fixed-size pool would stall the next request.
- [ ] Week 8 (2027-02-04) — Vacuum, dead tuples, stale stats. Level: analyze. Done when: After updates left unvacuumed, you read n_dead_tup, last_autovacuum, and last_autoanalyze for that table and say how an open transaction or stale stats would worsen or hide a bad plan.
- [ ] Week 9 (2027-02-11) — The incident note. Level: evaluate. Output: outputs/week-9-incident-note.md (exercises: tracing one slow query to its cause across plan, locks, connections and vacuum). Done when: You save a one-page note on a planted incident that states what the query asked for, why the plan was expensive or wrong, and which of connections, locks, vacuum, or bloat made it worse or hid the cause.

## Streak

- Last active: —
- Consecutive active days: 0

## Calibration

- Readings: 0
- Gap: —

## Status

- taught: 0
- recalled: 0
- transferred: 0
- automatic: 0
