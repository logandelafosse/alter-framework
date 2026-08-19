---
topic: systems-design
milestone: Week 1 — core vocabulary
---

## Sources

- title: Designing Data-Intensive Applications
  kind: textbook
  url: https://www.oreilly.com/library/view/designing-data-intensive-applications/9781491903063/
  authority: The canonical practitioner textbook for distributed systems fundamentals.
  use: Read chapters 1 and 2 for the vocabulary milestone.
  ignore: Skip the deeper database-internals chapters until later.

- title: The Dynamo Paper
  kind: paper
  url: https://www.allthingsdistributed.com/files/amazon-dynamo-sosp2007.pdf
  authority: Primary source for the eventual-consistency model used by Amazon.
  use: Read the sections on consistency and partitioning.
  ignore: Ignore the implementation-specific details of the original system.

- title: MIT 6.824 Distributed Systems
  kind: course
  url: https://pdos.csail.mit.edu/6.824/
  authority: The standard graduate course with primary readings and labs.
  use: Watch the first lecture and skim the RPC reading.
  ignore: Skip the lab implementation for now.

## Ignore

- Medium "system design" listicles — secondary, unverifiable, and often wrong.
- Vendor blogs pushing a specific database — biased, not ground-truth.
