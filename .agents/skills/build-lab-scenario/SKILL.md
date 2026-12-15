---
name: build-lab-scenario
description: Build a break-it-then-fix-it lab ticket for an ALTER course, aimed at the ideas the learner missed, and prove it on the real lab before the learner sees it. Use when the learner wants more lab practice, a troubleshooting ticket, a scenario, or a drill on what they got wrong; after a Probe, Tutor or practice session leaves fails or partials; or when the Orchestrator reaches the lab step. Currently the Fortinet course only (labs/fortinet).
---

# Build a lab scenario

A **scenario** is a fault ticket on the learner's own lab. The lab starts working, something is broken, and the learner diagnoses and fixes it with real tools. Each scenario targets an idea the learner missed. A learner who has the idea should find the fault fast; one who lacks it should go wrong in a predictable way. That gap is what makes the result count as evidence.

You write one file, `courses/<topic-slug>/scenarios/<id>.json`. Scripts choose the target, check the file and prove it on the FortiGate. Run every command from the repository root.

## Steps

### 1. Ground

Run `node scripts/scenario-ground.mjs courses/<topic-slug>`.

- `BLOCKED` or `NOTHING TO DRILL` ends the run. Report the line word for word.
- `READY` lists the missed nodes in order. Aim the scenario at the first one. You may add a second node from the list if one fault naturally tests both.

Then read the node's statement in `graph.json`, its step in `curriculum.md` `## Sequence`, and its section in `objectives.md`. Open the documentation page the objective lists, for the course's FortiOS version (8.0 for NSE 4 steps, 7.6 for NSE 5 steps). That page is your `source` and your reference for CLI syntax. CLI you write from memory is the most common way a scenario fails validation.

**Done when** you can state the node, the misconception the learner showed (read their answer in the session log the evidence names), and the source URL.

### 2. Design the fault

Pick one fault that turns the misconception into a symptom. For `policy-route-vs-sdwan-rule`, a learner who thinks SD-WAN rules win will look at SD-WAN and find it configured correctly. The real cause is a policy route that matches first.

- The ticket describes symptoms the way a user or a NOC would: what is slow, what fails, from where. Never the cause, never the config line.
- The learner sees the scenario's `id` (in the file path `run` prints) and its `title`. Name both after the symptom, such as `branch-web-slow-after-change`, never after the node or the cause. Tags name nodes by handle for the same reason.
- `tools` lists the diagnostics that reveal the cause: `diagnose debug flow`, `diagnose sniffer packet`, the session table, `diagnose firewall proute list`, `diagnose sys sdwan service`. Those are the course's troubleshooting habits.
- `base` builds the working setup from the `clean` snapshot, which has port1 on DHCP, admin SSH by key, and nothing else. Configure everything else the scenario needs here: port3 and DHCP for the LAN client, SD-WAN members, health checks, policies. On 8.0 a new DHCP server entry only answers FortiSwitch and FortiExtender until you `set vci-match disable`. The isp leases port1 `10.101.0.50` (gateway `10.101.0.1`) and port2 `10.102.0.50` (gateway `10.102.0.1`) and answers DNS on both gateways.
- `fault` breaks it. `netem` adds link conditions, such as loss on WAN1 to fail an SLA, and stays applied through the fix.
- `fix` is the smallest config change that restores service. `root_cause` is one sentence naming what the learner must find.

**Done when** you can say in one sentence why a learner with the misconception would look in the wrong place.

### 3. Write the checks

Each check runs a command and matches its output against `expect`, a regular expression. Together the checks must pass on the working lab and fail on the broken one.

- Check behavior first: does the LAN client reach the internet (`curl -s -o /dev/null -w '%{http_code}' https://example.com` expecting `^200$`), which way does a session leave (`diagnose sys session list` expecting `oif=port1`)? A check that greps the config passes for a fix that edits the same line, and fails for a different fix that also works.
- `on: "client"` runs as root on the lan-client VM, a Debian host with curl, dig, traceroute, mtr, iperf3 and tcpdump. Its LAN interface is `lan`. The runner asks for a new lease after each stage. `on: "fgt"` runs FortiOS CLI over SSH.
- FortiOS echoes the command, so `expect` must not match the command text. The checker rejects one that does.

### 4. Write and check the file

Write `courses/<topic-slug>/scenarios/<id>.json`:

```json
{
  "version": 1,
  "course": "<topic-slug>",
  "id": "<slug>",
  "title": "<the ticket's subject line>",
  "nodes": ["<target node id>"],
  "fortios": "8.0",
  "source": "<a URL listed in library.md or objectives.md>",
  "ticket": "<symptoms only>",
  "tools": ["<diagnostic command>"],
  "base": ["<CLI line>"],
  "fault": ["<CLI line>"],
  "netem": [{ "wan": "wan1", "args": "80ms 2%" }],
  "fix": ["<CLI line>"],
  "checks": [{ "id": "<slug>", "on": "client", "run": "<command>", "expect": "<regex>" }],
  "root_cause": "<one sentence>"
}
```

CLI lines are sent one per line, as you would type them (`config ...`, `edit ...`, `set ...`, `next`, `end`). The checker refuses lines that reboot or wipe the VM, change admin accounts or licensing, or drop SSH from `allowaccess`, because the runner would lose the lab.

Run `node scripts/check-scenario.mjs courses/<topic-slug> courses/<topic-slug>/scenarios/<id>.json`.

**Done when** it prints `VALID`.

### 5. Prove it on the lab

Run `node labs/fortinet/scenario.mjs validate courses/<topic-slug> courses/<topic-slug>/scenarios/<id>.json --vm <vm>`. It resets the VM to `clean`, then requires that:

1. every check passes after `base`
2. at least one check fails after `fault` and `netem`
3. every check passes after `fix`

Each `INVALID` line names the stage that failed. A CLI rejection quotes the FortiOS error. Fix the JSON and run it again. If the lab is not up (`lab status`), stop: the scenario is unproven and the learner does not get it. Say so in the report.

**Done when** it prints `VALID`.

### 6. Hand it to the learner

The scenario runs inside a Practice session, so the Registrar records it like any other answer.

1. Run `node scripts/next-prompt.mjs courses/<topic-slug> --nodes <the scenario's nodes>` and use its tag as the first line of the turn.
2. Run `node labs/fortinet/scenario.mjs run courses/<topic-slug> <file> --vm <vm>` and post the ticket and tools it prints under the tag.
3. The learner works the lab, runs the `check` command it printed, and answers on three lines: `answer:` the root cause and the fix, `thinking:`, `confidence:`. Their message includes the `check` output.
4. Then show `root_cause`. Do not hint before their answer unless they ask; each hint follows the Practice hint ladder.

### 7. Report

Give the scenario file, its node ids, the `validate` result and the VM it ran on. Name any missed node you skipped and why.
