---
topic: systems-design-and-architecture
destination: Whiteboard a complete, defensible system design for any common interview system (URL shortener, rate limiter, news feed, chat, notifications, search autocomplete, key-value store) in under 45 minutes, walking the requirements → estimation → data model → high-level design → deep dives framework and justifying every trade-off out loud.
baseline: Backend engineer who writes code daily but has no formal training in development or systems design; comfortable with day-to-day services, unfamiliar with the interview's design vocabulary and frameworks.
time_budget: ~2.3 hours/week (20 min/day)
---

## Sequence

The path is a straight spine: learn the interview framework first (it is the skeleton every design hangs on), then fill it with the four core building blocks, then practice composing those blocks on canonical case studies, and finish by synthesizing on unseen systems under a timer.

1. **The interview framework (non-negotiable first step).** Internalize the 5-step skeleton and say it out loud from memory: (1) clarify requirements — functional, non-functional, scale/DAU, read-vs-write ratio; (2) back-of-envelope estimation — QPS, storage, bandwidth; (3) data model + API sketch; (4) high-level design — boxes and arrows; (5) deep dives — pick 2–3 bottlenecks and go one level deeper. Practice it on a toy problem (design the skeleton of a URL-shortening *service*) writing, not typing.

2. **Back-of-envelope fluency.** Memorize ballpark magnitudes, not exact figures: L1/L2/RAM/SSD/disk/network round-trip orders of magnitude; ~1M DAU ≈ ~10 QPS; how to convert an object size × count into storage and bandwidth. The skill is fast order-of-magnitude arithmetic, not precision.

3. **Building block — load balancing + API gateway.** Load-balancing strategies (round-robin, least-connections, consistent hashing), L4 vs L7, health checks, and where the load balancer sits in a design. You must be able to explain *why* consistent hashing is chosen when servers come and go.

4. **Building block — caching.** Read-heavy patterns; cache-aside vs write-through vs write-back; eviction (LRU/LFU/TTL); invalidation vs expiration; cache stampede; caching tiers (CDN, application, database). End by articulating your personal *default* cache policy.

5. **Building block — databases.** The SQL-vs-NoSQL decision tree; indexing; replication (leader–follower); sharding (key/hash/range) plus resharding and hotspots; when to denormalize. The output is a decision you can justify in one sentence.

6. **Building block — message queues + async processing.** Queues as decoupling, backpressure, and durability; pub/sub; retries, dead-letter queues, idempotency; when to choose async over a synchronous call. End by answering "why not just call it directly?" crisply.

7. **Case studies (small): URL shortener + rate limiter.** Full framework pass on each — these are the "hello world" of system design interviews. Every step from requirements to deep dive, timed, out loud.

8. **Case studies (medium): chat system + notification system.** Real-time delivery, WebSockets, presence, message fan-out, offline handling, delivery guarantees, notification routing/preferences/deduplication.

9. **Case studies (medium-large): news feed, search autocomplete, key-value store.** Fan-out-on-read vs fan-out-on-write (news feed); trie + top-K aggregation + prefix caching (autocomplete); consistent hashing, replication, quorum read/write, eventual vs strong consistency (key-value store).

10. **Synthesis + mock rehearsal.** Given *unseen* systems (e.g., distributed job scheduler, metrics & alerting), produce a full design under a timer, then self-review against a rubric. Finish by writing a one-page personal "go-to answers" sheet: your default cache policy, default database choice, default scale-out story, default consistency story.

## Cut list

- **Academic consensus algorithms (Paxos/Raft proofs, Byzantine fault tolerance, vector/Lamport clock math).** Reason: at mid-level you only need the *idea* — leader election, quorum, "majority acks" — never the proof. The proofs eat weeks and never appear on a whiteboard.
- **Formal CAP theorem derivations and consistency-model theory (linearizability proofs, CRDTs).** Reason: interviews want the "pick 2 of 3 under partition" intuition, not rigor. You need the one-liner, not the literature.
- **Academic papers in full (Dynamo, Bigtable, Spanner, MapReduce, Kafka).** Reason: read one-page summaries and "what it taught us" write-ups; the papers themselves are a multi-week sink with low whiteboard ROI.
- **Database/storage-engine internals (B-tree and LSM-tree implementations, WAL format, compaction strategies, query optimizer).** Reason: you explain trade-offs between engines, you do not build one. Depth here is off-scope and untested.
- **Infrastructure/ops depth (Kubernetes internals, service meshes, Terraform, container runtimes, kernel/network tuning).** Reason: adjacent but not the interview. Mentioning "autoscaling handles it" is enough; the internals are not asked.
- **Machine-learning system design (recommendation architecture, feature stores, training/serving pipelines).** Reason: a separate interview track. Treat a recommender as a black box unless you are explicitly interviewing for an ML role.
- **Frontend system design (component architecture, design systems, rendering performance).** Reason: a different track entirely; including it dilutes the 20-min/day budget.
- **Coding/algorithm practice (LeetCode-style).** Reason: orthogonal skill. The system design interview is whiteboard reasoning, not code — do not spend this budget on it.
- **Memorized vendor numbers (exact AWS latency tables, service limits, pricing).** Reason: estimation is order-of-magnitude; exact figures go stale and are never the differentiator.
- **Distributed transactions / sagas / two-phase commit / exactly-once semantics deep dives.** Reason: you need "idempotency + retry + at-least-once" fluency, not transaction-coordinator internals.

## Milestones

Each milestone is sized to ~2.3 hours (about 7 × 20-minute sessions) and is checkable.

- **Week 1 — Framework + estimation.** Recite the 5-step framework from memory and hand-write the numbers cheat sheet (latency magnitudes, QPS/storage conversions) with no errors; apply the framework in writing to one toy design.
- **Week 2 — Load balancing + caching.** Diagram and explain load-balancing strategies and cache-aside/invalidation/eviction; answer three "which policy and why" prompts in writing without notes.
- **Week 3 — Databases.** Draw the SQL-vs-NoSQL decision tree and explain replication plus three sharding schemes; choose the right database for three given requirement sets and justify each in one sentence.
- **Week 4 — Message queues + async.** Diagram a producer/consumer with retries, dead-letter, and idempotency; correctly identify sync-vs-async for three scenarios and explain why.
- **Week 5 — URL shortener + rate limiter.** Produce a full framework-pass whiteboard for each (30 minutes each), hitting all five steps; record or self-review and note the weakest step.
- **Week 6 — Chat system.** Full whiteboard covering WebSockets, presence, message fan-out, offline delivery, and one deep dive (scale to 10M DAU).
- **Week 7 — News feed + notification system.** Whiteboard both; explain fan-out-on-read vs fan-out-on-write, and notification routing/preferences/deduplication.
- **Week 8 — Search autocomplete + key-value store.** Whiteboard autocomplete (trie, top-K aggregation, prefix caching) and a key-value store (consistent hashing, replication, quorum read/write).
- **Week 9 — Novel-system synthesis.** Given one unseen system (distributed job scheduler or metrics & alerting), produce a complete design in 45 minutes, then self-review against the rubric and fix the gaps you find.
- **Week 10 — Capstone mock.** Complete two timed, cold end-to-end mocks hitting every framework step with no unaddressed deep dive; finalize the one-page "go-to answers" sheet.
