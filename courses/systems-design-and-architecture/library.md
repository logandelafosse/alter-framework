---
topic: systems-design-and-architecture
milestone: Week 1 — Framework + estimation (5-step interview framework and back-of-envelope estimation fluency)
---

## Sources

- title: The System Design Primer (donnemartin/system-design-primer)
  kind: tool
  url: https://github.com/donnemartin/system-design-primer
  authority: The de-facto canonical open-source system-design-interview reference (365k+ GitHub stars, maintained since 2017). It is the original home of the "how to approach a system design interview question" steps and the back-of-envelope / powers-of-two / latency appendix that nearly every prep guide links back to — canonical primary material, not a summary.
  use: Read three anchored sections only, in order, across Sessions 1–2 (20 min each): (1) "How to approach a system design interview question" — Steps 1–4, which are the requirements → high-level → deep-dive spine of your 5-step framework; (2) "Back-of-the-envelope calculations" plus the "Powers of two table" appendix — transcribe both into your hand-written cheat sheet; (3) the "Latency numbers every programmer should know" appendix. Finish by reciting the steps aloud from memory.
  ignore: Skip the entire "System design interview questions with solutions" folder (pastebin/twitter/web-crawler/mint) — that is Week 5–9 case-study material. Skip the topic index (load balancer/cache/database sections) — those are Week 2–4 building blocks. Do not install the Anki decks yet; retrieval practice only helps once the framework and numbers are in memory.

- title: "Designs, Lessons and Advice from Building Large Distributed Systems" (Jeff Dean, LADIS 2009 keynote)
  kind: primary-doc
  url: https://www.cs.cornell.edu/projects/ladis2009/talks/dean-keynote-ladis2009.pdf
  authority: The primary source of the latency magnitudes every estimation exercise rests on — Jeff Dean's own keynote slides, where the "Numbers Everyone Should Know" table (L1 0.5 ns … disk seek 10 ms … CA→Netherlands→CA 150 ms) was first published. Every downstream table (the jboner gist, the Primer appendix) is a copy of this one.
  use: One 10–15 minute pass (Session 3). Go straight to the slide with the latency table and the design-advice bullets beneath it (memory fast / disk slow / writes ≈ 40× reads / architect for scaling writes / optimize wide). You only need the numbers table and those 5–6 heuristics — not the rest of the deck.
  ignore: Skip the Google war-story slides (BigTable/MapReduce/Spanner internals) — that is case-study flavor for Weeks 5–9. Ignore the 2009-era hardware specifics; you memorize orders of magnitude, not exact figures.

- title: "Latency Numbers Every Programmer Should Know" (jboner/2841832 gist)
  kind: tool
  url: https://gist.github.com/jboner/2841832
  authority: The definitive community-standard rendering of Jeff Dean's numbers (5k+ stars, 2.4k forks), explicitly crediting Dean and Norvig; it is the exact table the System Design Primer's appendix reproduces and the one interview preppers actually memorize. Ground-truth by canonical adoption, not original research.
  use: Memorize the table in two passes (Sessions 4–5, 15–20 min each): first the ns/µs/ms column, then the "humanized" companion gist (hellerbarde/2843375, linked at the bottom) that maps each number to a physical timescale. Goal: recite the L1 → memory → SSD → disk-seek → same-DC → cross-continent ladder cold, then write it onto your cheat sheet from memory.
  ignore: Skip the LLM-inference rows appended after 2024 and the long comment thread — noise. Ignore exact figures and year-stamps; the skill is the order-of-magnitude relationships (memory 100 ns vs disk seek 10 ms vs cross-continent 150 ms), not precision.

- title: "Google Pro Tip: Use Back-of-the-Envelope Calculations to Choose the Best Design" (High Scalability)
  kind: primary-doc
  url: https://highscalability.com/blog/2011/1/26/google-pro-tip-use-back-of-the-envelope-calculations-to-choo.html
  authority: The canonical worked example of the estimation method — High Scalability's first-party write-up directly quoting Jeff Dean (with his original numbers table) and his Stanford EE380 example, which is where the "back-of-the-envelope" pro tip entered common usage and what the System Design Primer links to for its own back-of-envelope section.
  use: One 20-minute session (Session 6) doing, not reading: study the "Example: Generate Image Results Page of 30 Thumbnails" — serial 560 ms vs parallel 18 ms — then redo the arithmetic yourself using the jboner numbers. That single exercise is the whole skill: estimate = object count × per-object cost, compared across design options. Then apply it to your toy problem (URL shortener: 1M DAU ≈ 10 QPS → storage for N shortened URLs).
  ignore: Skip the "Related Articles" links and the site's current ByteByteGo/Kafka cross-posts — case-study noise. Ignore the "System Design Interview Course" signup funnel at the top; the free content above already covers this milestone.

## Ignore

<!-- Defense from distraction: what to avoid entirely for this milestone, and why -->

- **Case-study walkthroughs** — "How I designed a URL shortener/chat/news feed" posts, ByteByteGo deep-dive videos, and solution blogs. Why: they hand you a finished architecture before you own the 5-step skeleton, and they are Weeks 5–9 material; copying a specific design now short-circuits the framework-internalization goal.
- **Vendor-specific latency/pricing tables** — AWS/Azure/GCP latency charts, service limits, "DynamoDB vs RDS" comparisons. Why: exact figures go stale and are never the differentiator; estimation is order-of-magnitude only.
- **Paid course funnels** — Grokking/Educative, DesignGurus, ByteByteGo's paid book, "system design cheat sheet" landing pages. Why: the Week 1 content (framework + numbers) is fully covered by the free canonical sources above; a paid course is a time and money sink at this stage.
- **Random Medium/Substack listicles** — "Top 10 system design tips", "5 things every engineer should know". Why: unattributed, unaudited, and often contradict the canonical numbers; they add noise, not ground truth.
- **Full academic papers** — Dynamo, Bigtable, Spanner, MapReduce, Raft/Paxos. Why: off-scope for a framework+estimation milestone and a multi-week sink; the one-line idea is all the interview needs.
- **Coding/LeetCode and ML/frontend system design** — orthogonal tracks. Why: this budget is for whiteboard reasoning, and ML/frontend are different interview tracks entirely.
