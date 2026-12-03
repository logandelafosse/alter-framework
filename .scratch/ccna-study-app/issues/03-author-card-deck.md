# Author the CCNA flashcard deck

Status: ready-for-human
Type: task

## What to build

`templates/ccna-study/src/content/cards.json`: an array of `{ id, topic, front, back }`, where `topic` is a blueprint ID and `id` is `<topic>-<n>` (e.g. `"3.3-4"`).

- 3-8 cards per topic, more for `learn`-tier topics. Expect roughly 150-180 in total.
- Write cards from each topic's key concepts and commands in `curriculum.md`. Good cards ask one thing and have a short, checkable answer. Some examples:
  - "OSPF neighbors stuck in ExStart usually point to what mismatch?" → "MTU"
  - "Default administrative distance of OSPF?" → "110"
  - "Which IOS command makes a switch the root for VLAN 10 with priority below the current root?" → "`spanning-tree vlan 10 root primary`"
- Prefer recall of facts, commands, output interpretation and cause→symptom pairs. Avoid yes/no and "list everything about X" cards.
- Facts must match Cisco documentation and the RFCs in `courses/ccna-200-301-v2/library.md`. If a value differs by platform or version (e.g. VRRP syntax on IOS XE), say so on the card or leave it out.
- Nothing from the curriculum's cut list.

Add `cards.test.ts`: every topic ID from the parsed course has at least 3 cards, every `topic` value is a real topic ID, card IDs are unique, and no `front` or `back` is empty.

## Acceptance criteria

- [x] Tests pass.
- [ ] A human (Logan) spot-checks at least 10 random cards before this issue is resolved. Record the check under `## Comments`.

## Blocked by

- 02-curriculum-parser

## Comments

- 2026-12-03 (agent): Deck authored and waiting on Logan's spot-check, so the status is `ready-for-human`, not resolved. `cards.test.ts` was written first (it failed because `cards.json` was missing). 180 cards: 3-8 per topic, with more on `learn`-tier topics (about 7.3 on average vs 6.2 for refresh and 4.7 for leverage). The test also checks that IDs follow `<topic>-<n>` and that backticks are balanced. `npm test` (49 passing) and `npm run build` pass from `templates/`.
- Platform caveats are written on the cards: RADIUS 1812/1813 vs the older Cisco defaults 1645/1646 (4.1-2), and Cat6 at 10GBASE-T to about 55 m (1.1-3). VRRP configuration syntax is left out because it varies on IOS XE; the 3.4 cards cover reading status output and virtual MACs. ADs for EIGRP and BGP (3.1) are cards about reading the routing table, as the curriculum's 3.1 concepts list them, not protocol configuration. Nothing else draws on the cut list.
- To resolve: spot-check at least 10 random cards, record the check here, then set `Status: resolved`.
