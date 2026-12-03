# Author the CCNA flashcard deck

Status: ready-for-agent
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

- [ ] Tests pass.
- [ ] A human (Logan) spot-checks at least 10 random cards before this issue is resolved. Record the check under `## Comments`.

## Blocked by

- 02-curriculum-parser
