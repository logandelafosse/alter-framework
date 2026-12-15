---
topic: postgresql
milestone: Week 0 (2026-12-10) — The SQL the ORM sent
---

## Sources

- title: PostgreSQL Documentation 2.2. Concepts
  kind: primary-doc
  url: https://www.postgresql.org/docs/current/tutorial-concepts.html
  authority: The project's own SQL tutorial. It defines the words Postgres uses for the objects an ORM statement names: a table is a named collection of rows, and each row has the same named columns.
  use: Read the whole page. It is one short section. Then, on your logged statement, label each name after FROM as a table and each name in the select list or WHERE as a column.
  ignore: The nearby tutorial pages on creating and populating tables (2.3 and 2.4). You are labeling a statement the ORM already sent, not designing a schema. Also skip the cluster paragraph; a cluster is not a table.

- title: PostgreSQL Documentation 2.5. Querying a Table
  kind: primary-doc
  url: https://www.postgresql.org/docs/current/tutorial-select.html
  authority: The same official tutorial, and the page that owns SELECT, FROM, and WHERE. It states that a query has a select list, a table list, and an optional qualification, and that WHERE keeps only rows for which its Boolean expression is true.
  use: Read through the first WHERE example (`city = 'San Francisco' AND prcp > 0.0`). Stop there. Paste your logged statement into psql, end it with a semicolon, and in the note mark the select list, the FROM list, and the WHERE expression.
  ignore: The ORDER BY and DISTINCT examples on this same page. Week 1 owns how those change the rows that come back. Do not open the full SELECT reference (`sql-select.html`); it is the grammar for the whole language, including clauses this course cut.

- title: PostgreSQL Documentation 5.5.4 Primary Keys and 5.5.5 Foreign Keys
  kind: primary-doc
  url: https://www.postgresql.org/docs/current/ddl-constraints.html#DDL-CONSTRAINTS-PRIMARY-KEYS
  authority: The Data Definition chapter of the official manual. A primary key is the unique, not-null identifier of a row. A foreign key requires values in a column to match a row in another table. Those facts are not written in a typical ORM SELECT, so the statement alone cannot label them.
  use: Read only 5.5.4 and 5.5.5, through the first `REFERENCES` example. Then in psql run `\d` on each table named in your statement and copy the primary-key and foreign-key lines into the note. If a table has no foreign key, write that.
  ignore: Check, not-null, unique, and exclusion constraints on the same page. ON DELETE and ON UPDATE actions. The automatic btree created by a primary key; indexes are week 4. Do not query `information_schema` or `pg_catalog` by hand this week. `\d` already prints the keys.

- title: psql, Entering SQL Commands and the \d meta-command
  kind: tool
  url: https://www.postgresql.org/docs/current/app-psql.html
  authority: The manual for the client the milestone requires. It is the program that sends one statement to a local server and prints the result. `\d` is a psql meta-command, not SQL, and it is what shows columns and keys for a table.
  use: Read "Connecting to a Database" and "Entering SQL Commands" only, then the `\d` entry under Meta-Commands. Connect to a local database you can throw away (`psql` plus the database name). A line ending does not send the statement; a semicolon does. If the ORM log uses `$1` placeholders, substitute the logged values, or use the documented `\bind` before `\g`. Quit with `\q`.
  ignore: The option list, output formats, `\copy`, scripting variables, and every other backslash command. pgAdmin and other GUI clients. The tutorial's `createdb` chapter if you already have a local database. Do not point psql at production. `EXPLAIN` is week 2; do not run it yet.

## Ignore

- SQL cheat sheets, "SQL in 20 minutes" posts, W3Schools, Mode, and blog roundups of SELECT. They restate the tutorial and add clauses this week does not use. The four pages above already own the words you have to label.
- ORM docs and "what query does my ORM generate" articles (Django, SQLAlchemy, Prisma, ActiveRecord, and the rest). The course cut ORM mastery. Postgres never sees the method name. Start from the logged statement.
- The rest of the official tutorial and manual this week: joins (2.6), aggregates, the full SELECT grammar, indexes, EXPLAIN, transactions, `pg_stat_activity`, and vacuum. Each of those is a later milestone. Reading them now spends the 2 hours on words you cannot yet attach to this statement.
- Schema-design material: normalization, migration-writing guides, and "always use a surrogate key" threads. You need the key lines `\d` prints so you can name them. You do not need to redesign the tables.
- Version-feature lists and certification trivia. Table, column, primary key, foreign key, SELECT, FROM, and WHERE are stable. If `/docs/current/` (PostgreSQL 19 as of November 2026) does not match your local major version, open the same page under `/docs/<your-major>/` and still read only the sections named above.
