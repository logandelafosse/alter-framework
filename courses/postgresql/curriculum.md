---
topic: postgresql
destination: "Given a planted bad query, its EXPLAIN (ANALYZE, BUFFERS) plan, and a snapshot of connections, lock waits, and vacuum or bloat, write a one-page incident note a teammate can mark right or wrong: what the query asked Postgres to do, why the plan was expensive or wrong, and which of those operational facts made it worse or hid the cause."
baseline: "App engineer who reaches Postgres only through an ORM and rarely writes or reads SQL. Work uses Postgres. A recent bad-query incident is why they are here. No probe session was supplied; this baseline is that self-report, not a measured edge."
time_budget: "2 hours/week"
---

## Sequence

Practice only on a local Postgres you can throw away. `EXPLAIN (ANALYZE)` runs the query. Never use production as the lab.

0. **The SQL the ORM already sent.** Postgres never sees the method name. It sees one statement. Learn the words on that statement: table, column, primary key, foreign key, `SELECT`, `FROM`, `WHERE`. Run one logged statement in `psql` and label those words. This is the text every later plan is a plan for.

1. **What that statement asks for, in rows.** A filter keeps rows. An inner join drops non-matches. A left join keeps the left side. `ORDER BY`, `LIMIT`, and `GROUP BY` change which rows come back, not just how they look. An N+1 is many small asks; a join is one ask. Rewrite one ORM read as that ask. Without this, a plan node is a shape with no meaning.

2. **How the ask becomes a plan.** Three stages only: parse, plan, execute. `EXPLAIN` shows the plan and estimated cost. `EXPLAIN (ANALYZE, BUFFERS)` also runs it and adds actual time, actual rows, and shared buffer hits versus reads. Read top down. The top node is the result. Children feed it. Cost is a guess. Actual time is a measurement. You cannot call a plan wrong until you can separate those two.

3. **Read one bad plan out loud.** Nodes you must name: Seq Scan, Index Scan, Bitmap Heap Scan, Nested Loop, Hash Join, Sort. A plan is expensive when it reads far more rows or pages than the ask needed, or when estimated rows and actual rows disagree sharply. Hits mean the pages were already in memory. Reads mean they were not. If a Sort says `external merge`, or a Hash says more than one batch, that node spilled. Recognize the spill. Do not tune it.

4. **The btree that changes the plan.** An index is a second ordered structure on some columns, plus a pointer back to the heap row. The planner can use a btree when the filter matches the leading column and is selective enough. It will not use it when a function wraps the column, when the predicate matches most of the table, or when the filtered column is not the leading one. Add one btree, re-explain, and say which node changed. An Index Only Scan still depends on vacuum; that link is week 8, not a second index week.

5. **The transaction the request holds open.** `BEGIN`, `COMMIT`, `ROLLBACK`. The isolation level you need a name for is Read Committed. A transaction is a visibility boundary and a lock boundary. Your uncommitted update is invisible to another session. `idle in transaction` means the app opened a transaction and stopped talking, while Postgres still holds what that transaction touched. Locks and vacuum both wait on this fact.

6. **Who is waiting on whose lock.** Not the full lock matrix. Three facts: an ordinary read takes a weak lock that still blocks DDL; an `UPDATE` or `SELECT FOR UPDATE` takes a row lock; a migration or `VACUUM FULL` can stall the app. Find the waiter and the blocker in `pg_stat_activity` where `wait_event_type` is `Lock`. Name which session is the app's.

7. **The connection the slow query keeps.** A request holds a backend until the query finishes. A pool has a fixed number of slots. A slow query does not only hurt itself. It occupies a slot, and the next request waits or gets rejected. `max_connections` is a ceiling, not a project. From `pg_stat_activity`, count active, idle, and idle in transaction, and say which of those would exhaust a pool.

8. **Dead tuples, vacuum, and the stats that hide the cause.** `UPDATE` and `DELETE` leave dead row versions. Autovacuum removes them and refreshes the numbers the planner trusts. A transaction left open can block that cleanup. Stale stats make a later plan look randomly wrong. Read `n_dead_tup`, `last_autovacuum`, and `last_autoanalyze` for the table the bad query touched. This is how bloat and a bad plan are one incident, not two topics.

9. **The incident note.** On a planted local incident, put the ask, the plan, and the operational facts on one page. State what the query asked Postgres to do, why the plan was expensive or wrong, and which of connections, locks, vacuum, or bloat made it worse or hid the cause. That page is the destination. A teammate can mark it against the fixture.

## Cut list

- **Replication internals** (WAL, slots, logical decoding, failover). A bad plan is local. If the query ran on a replica, write "it may have been stale" and stop. Lag is a different incident.
- **Extension authoring.** Writing C or SQL extensions does not explain a plan, a lock, or a dead tuple.
- **Kernel and OS tuning** (sysctl, huge pages, I/O scheduler, NUMA). You will not get a better incident note from `vm.dirty_background_ratio`. You may see `shared_buffers` or `work_mem`. Do not tune them.
- **Certification trivia and version-feature lists.** The check is a note a teammate can mark, not a scored exam.
- **Index types other than btree** (GIN, GiST, BRIN, bloom, hash), except as a name if `EXPLAIN` prints one. The failure this course trains is a missing or unusable btree, or a seq scan that should have been an index scan.
- **Schema design as a craft** (normalization, partitioning, sharding, tablespaces, TOAST layout). You need table, key, and foreign key so you can read a join. You do not need to redesign the schema.
- **The rest of SQL** (window functions, recursive CTEs, `LATERAL`, JSON operators, full text, PL/pgSQL). Learn the clause in the statement you have. A language tour will not fit, and it is not the destination.
- **Pooler product choice and PgBouncer configuration.** You need to see that a pool has finite slots. You do not need to pick or configure a pooler.
- **Backups, PITR, roles, row-level security, and GRANT matrices.** They do not explain why this plan was expensive.
- **`VACUUM FULL`, `CLUSTER`, `pg_repack`, and reindex as procedures.** They take strong locks and can become the incident. Know that. Do not practice them.
- **Planner internals** (GEQO, cost-constant editing, hint plans). You need estimated rows versus actual rows. Forcing a plan hides the cause you are learning to name.
- **ORM mastery.** One rewrite in week 1 is enough. The skill is reading the SQL the ORM emitted, not collecting ORM tricks.
- **Production as the lab.** `EXPLAIN (ANALYZE)` executes the statement. A bad production query run again can make the incident worse. Plant the query locally.

## Unaided

None.

## Milestones

- Week 0 (2026-12-10) — The SQL the ORM sent. Level: understand. Done when: On a local Postgres, you have run one logged ORM statement in psql and labeled its tables, columns, primary or foreign keys, and WHERE clause in a short note.
- Week 1 (2026-12-17) — What the query asks for. Level: apply. Done when: You rewrite one ORM read as SQL and state, in rows, what it asks Postgres to return, filter, and join, including whether a second query would have been an N+1.
- Week 2 (2026-12-24) — Query to plan. Level: understand. Done when: For one statement, you point at the top plan node, name its child, and say which numbers are estimates and which are measurements from EXPLAIN (ANALYZE, BUFFERS).
- Week 3 (2026-12-31) — Read a bad plan. Level: analyze. Done when: For a planted slow query, you write five sentences naming the expensive node, the estimated versus actual rows, and whether buffers were hits or reads.
- Week 4 (2027-01-07) — The btree that changes the plan. Level: apply. Done when: You add one btree index, re-run EXPLAIN (ANALYZE, BUFFERS), and state which node changed and why the planner can use that index.
- Week 5 (2027-01-14) — The transaction the app left open. Level: apply. Done when: From two psql sessions, you show an uncommitted update still invisible to the other session, and you identify an idle-in-transaction session in pg_stat_activity.
- Week 6 (2027-01-21) — Who is waiting on whose lock. Level: analyze. Done when: You reproduce one lock wait and name the blocker session and the waiter session from pg_stat_activity.
- Week 7 (2027-01-28) — The connection a slow query keeps. Level: analyze. Done when: From a pg_stat_activity snapshot, you count active, idle, and idle-in-transaction sessions, and you state how one slow query in a fixed-size pool would stall the next request.
- Week 8 (2027-02-04) — Vacuum, dead tuples, stale stats. Level: analyze. Done when: After updates left unvacuumed, you read n_dead_tup, last_autovacuum, and last_autoanalyze for that table and say how an open transaction or stale stats would worsen or hide a bad plan.
- Week 9 (2027-02-11) — The incident note. Level: evaluate. Output: outputs/week-9-incident-note.md (exercises: tracing one slow query to its cause across plan, locks, connections and vacuum). Done when: You save a one-page note on a planted incident that states what the query asked for, why the plan was expensive or wrong, and which of connections, locks, vacuum, or bloat made it worse or hid the cause.
