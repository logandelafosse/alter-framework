---
topic: fortinet-sdwan-nse4-nse5
destination: Hold the Fortinet NSE 5 certification in Secure Networking by 2027-04-18, by passing NSE 4 - FortiOS 8.0 Administrator by 2027-02-28 and NSE 5 - SD-WAN 7.6 Core Administrator by 2027-04-18, having passed every step's mastery check.
baseline: Former network engineer (4 years, CCNA ~2016, Juniper JNCIS-SEC, so zone/policy firewalls and IPsec are familiar), then 6 years sales engineering, now a software engineer. No FortiOS-specific experience assumed; strong on Linux, scripting and reading debug output.
time_budget: 6 hours/week
---

Certification path (NSE program as restructured on 2026-07-15):

- **NSE 4**: pass the FortiOS Administrator exam.
- **NSE 5 in Secure Networking**: hold an active NSE 4 and pass one NSE 5 Secure Networking exam. This course uses SD-WAN Core Administrator.
- Each certification is valid two years. NSE 4-6 exams cost $200 each (USD, Pearson VUE).
- Next step after this course: **NSE 7 Secure Networking Architect** ($400; recommended training includes SD-WAN Enterprise Administrator). It needs NSE 4 plus NSE 5 in the same track.

Why the Secure Networking track and not SASE: the SASE-track NSE 5 exam (FortiSASE and SD-WAN Core Administrator) also tests FortiSASE, FortiClient and FortiAuthenticator. You can't lab those without a FortiSASE tenant.

Official exam facts (public exam pages on training.fortinet.com, read 2026-12-07):

- **NSE 4 - FortiOS 8.0 Administrator**
  - 100 minutes, 50-60 questions, pass/fail, FortiOS 8.0.0. No end date is listed.
  - Deployment and system configuration: 25-35%. Includes initial configuration, logging and FortiAnalyzer registration, FGCP HA, resource diagnostics, FortiGate VMs in the cloud, and FortiSASE.
  - Firewall policies and authentication: 20-25%. Includes tags, SNAT/DNAT, LDAP/RADIUS, FSSO and FortiIdentity Cloud SSO.
  - Content inspection: 25-30%. Includes SSL inspection, web filtering, application control, AV and IPS, with the 8.0 GenAI/DLP and AI/ML items.
  - Routing: 10-15%. Static routing and SD-WAN only, including underlay bandwidth.
  - VPNs: 10-15%. IPsec only, including TLS 1.3-based and quantum-safe IPsec.
- **NSE 5 - SD-WAN 7.6 Core Administrator**
  - 60-70 minutes, 30-35 questions, pass/fail, FortiOS 7.6 and FortiManager 7.6.
  - SD-WAN architecture and concepts: 15-25%.
  - Traffic control, rules and routing: 35-45%.
  - Centralized management, visibility and troubleshooting: 35-45%.

The two exams use different FortiOS versions: the NSE 4 labs and docs are 8.0, and the NSE 5 labs and docs are 7.6.

**Topic list and sources:** `objectives.md` in this folder lists every exam sub-objective. Each one maps to a public Fortinet documentation page (docs.fortinet.com) or a Fortinet staff knowledge-base article (community.fortinet.com Technical Tips). Study each step from its listed pages. Items marked GAP have no public page yet; take those from the official course.

Step IDs: N4-D1..D5 follow the NSE 4 domains; S1..S4 follow the NSE 5 domains (S1 architecture, members, zones and health checks; S2 rules, routing and sessions; S3 visibility and troubleshooting; S4 centralized management).

Tiers: **refresh** = known concept, new FortiOS syntax · **learn** = new · **leverage** = software background gives a head start.

Pacing (re-planned 2026-12-15 for 6 hours/week): the step hours are unchanged, so the 8-hour steps run over into the next week. Weeks 2-3 are light holiday weeks of about 3 hours each. NSE 4 has about 54 hours of steps in weeks 1-11, which hold about 60 hours. NSE 5 has about 38 hours (counting 5 for its review) in weeks 12-18, which hold about 42.

Daily habits:

- 15 min spaced-repetition review, with cards generated from each objective in `objectives.md`.
- Every lab ends with a "break it, then fix it" pass, diagnosed only with `diagnose debug flow`, `diagnose sniffer packet` and the session table.
- Keep every lab config as a text backup in `outputs/`.

## Lab tooling

Three tiers, cheapest first. Week 0 sets up tier 1 and decides on tier 2.

1. **Free home lab.**
   - Use the FortiGate-VM permanent trial license on plain KVM/libvirt, built by `labs/fortinet/` (two NAT WAN networks, an isolated LAN and a podman LAN client).
   - Trial limits: one VM per FortiCloud account, 1 vCPU / 2 GB, low encryption only, at most three interfaces, firewall policies and routes, no FortiGuard.
   - **The 8.0 risk:** the 8.0 Administration Guide still describes the permanent trial. However, a Fortinet staff answer (Sept 2026) says a trial VM can't be *upgraded* to 8.0, because the trial lacks the firmware-update entitlement. Another user reports an 8.0 VM showing "License Status: Invalid".
   - **Result (2026-12-08):** a fresh FortiGate-VM 8.0.3 (build 0253) KVM image licensed as a permanent trial: License Status Valid. Use 8.0 for weeks 1-11; tier 2 is not needed for licensing.
   - Week 0 tests a *fresh* 8.0 VM image with the trial. If that fails, run 7.6 for the hands-on basics (most CLI is the same) and use tier 2 for 8.0-only features.
   - The trial allows one VM per FortiCloud account, so run one FortiGate at a time: 8.0 for weeks 1-11, then decommission it and rebuild on 7.6 for the SD-WAN weeks. Add a FortiManager-VM 7.6 with its free permanent trial (3 devices) in week 12. When both are trials, put FortiManager in low-encryption mode first.
   - Use `tc netem` on the WAN links for latency, jitter and loss.
   - Before re-registering a rebuilt VM, decommission the old serial in FortiCloud.
   - Don't start with containerlab or EVE-NG. Containerlab's `fortinet_fortigate` kind is only tested with 7.0.14. Users report 7.6.3/7.6.4 images failing to boot on EVE-NG Community.
2. **Fortinet on-demand labs.**
   - The self-paced courses are free. Lab access inside each course is bought separately, by credit card in the course or as a reseller SKU. CDW lists 15 h at about $233 and 20 h at about $298.
   - These labs are fully licensed and cover HA, FortiManager and the 8.0 features a trial VM can't run.
   - Now recommended for both courses: FortiOS 8.0 Administrator, given the trial risk above, and SD-WAN Core Administrator.
3. **Hardware.**
   - A desktop FortiGate (e.g. 40F/60F) has no 3-interface limit.
   - Firmware downloads need an active support contract.
   - Only worth it if you'll keep using it for the NSE 7 path.

## Sequence

0. **Setup** (week 0).
   - Create a FortiCloud account.
   - Enroll in the free self-paced FortiOS 8.0 Administrator and SD-WAN Core Administrator courses on training.fortinet.com.
   - Turn every line of `objectives.md` into a card.
   - Build tier 1 from *Lab tooling* with `labs/fortinet/`: test a fresh FortiGate-VM 8.0 with the trial (port1 = WAN1, port2 = WAN2, port3 = LAN). Keep it if it licenses; otherwise run 7.6. FortiManager waits for week 12.
   - Decide on tier 2 before week 1.
   - Take a 20-question baseline quiz across the five NSE 4 domains.

1. **N4-D1a Initial configuration** — Configure · learn · 8 h · week 1 · NSE 4 domain 1 (objective 1.1)
   - Key concepts:
     - [ ] Factory defaults; GUI vs CLI; `config`/`edit`/`set`/`next`/`end`; `show` vs `get` vs `show full-configuration`
     - [ ] FortiGuard licenses and what each unlocks; what a trial VM lacks
     - [ ] Administrative access: admin profiles, trusted hosts, per-interface access; interfaces, VLANs, zones
     - [ ] DHCP server; configuration backup/restore (encrypted vs plain); firmware upgrade paths
     - [ ] FortiAI assistant and CLI Code Lab: what it does and where it appears
   - Commands: `get system status`; `config system interface`; `config system dhcp server`; `execute backup config`; `execute ping` / `execute traceroute`
   - Labs:
     - [ ] Build the base box from the console: interfaces, admin access, LAN DHCP, a backup to your host
   - Mastery check: From a factory-reset VM, reach a working LAN with DHCP and safe admin access in under 20 minutes using CLI only.

2. **N4-D2a Firewall policies, tags and NAT** — Configure · refresh · 6 h · weeks 2-3 · NSE 4 domain 2 (objectives 2.1-2.2)
   - Split: week 2 covers policy matching and tags; week 3 covers SNAT, DNAT, the lab and the mastery check.
   - Key concepts:
     - [ ] Policy match fields, top-down first match, implicit deny; flow vs proxy inspection mode per policy; policy traffic logging
     - [ ] Address and policy tags, dynamic tag address groups, color/tag organization
     - [ ] SNAT: outgoing interface vs IP pools (overload, one-to-one, fixed port range, port block); central SNAT
     - [ ] DNAT with VIPs and port forwarding; central DNAT
   - Commands: `config firewall policy`; `config firewall vip`; `config firewall ippool`; `config firewall central-snat-map`; `diagnose debug flow trace start`
   - Labs:
     - [ ] Outbound PAT for the LAN and one VIP to a LAN server; then break the policy order and diagnose with debug flow
   - Mastery check: From a `diagnose debug flow` trace, name the policy ID matched (or the deny) and the NAT applied.

3. **N4-D2b Authentication and SSO** — Configure · learn · 3 h · week 4 · NSE 4 domain 2 (objectives 2.3-2.4)
   - Key concepts:
     - [ ] Remote LDAP and RADIUS servers, user groups in policies, monitoring users in the GUI
     - [ ] Active vs passive authentication; FSSO DC agent mode vs collector agent; FSSO login issues
     - [ ] FSSO vs ZTNA identity; SSO with FortiIdentity Cloud
   - Commands: `config user ldap`; `diagnose test authserver ldap <server> <user> <pw>`; `diagnose firewall auth list`
   - Labs:
     - [ ] Point the box at an LDAP container from the CCNA lab; require group membership for web access
   - Mastery check: Explain why a user did or didn't match a user-based policy from the auth list and debug flow.

4. **N4-D1b Logging and session helpers** — Configure · leverage · 3 h · week 4 · NSE 4 domain 1 (objective 1.2)
   - Key concepts:
     - [ ] Log workflow, log types and storage options; FortiAnalyzer device registration; syslog
     - [ ] Viewing and searching logs; logging specific events and traffic
     - [ ] Session helper statistics; telemetry hooks (course only)
   - Commands: `config log syslogd setting`; `execute log filter`; `execute log display`
   - Labs:
     - [ ] Send logs to the rsyslog container from the CCNA lab; trace one blocked session from log to policy
   - Mastery check: Given a log line, name its type, the policy that produced it and why it was logged.

5. **N4-D3a Encrypted traffic and inspection modes** — Configure · learn · 3 h · week 5 · NSE 4 domain 3 (objectives 3.1-3.2)
   - Key concepts:
     - [ ] Full SSL/SSH inspection for outbound traffic vs certificate inspection; private CA certificates on endpoints; certificate issues
     - [ ] TLS 1.3 key negotiation, including hybrid post-quantum key exchange in deep inspection
     - [ ] Flow vs proxy inspection: what each can and can't do
   - Labs:
     - [ ] Turn on deep inspection for the LAN host, import the CA on the client, then exempt one category and compare logs
   - Mastery check: For a browser certificate warning, say whether inspection caused it and the fix.

6. **N4-D3b Web filtering, application control and GenAI DLP** — Configure · learn · 5 h · week 5 · NSE 4 domain 3 (objectives 3.2-3.3)
   - Key concepts:
     - [ ] Web filter profiles, FortiGuard categories, URL filters, web filtering issues
     - [ ] Application control: profile mode, event monitoring, matching issues; GenAI application control
     - [ ] DLP that blocks GenAI chatbots (keyword dictionaries, sensors, profiles); OCR on DLP; FortiData labels
   - Labs:
     - [ ] Web filter and application control profiles using static URL filters and local overrides; a DLP keyword sensor on an LLM site; verify in logs
   - Mastery check: Predict the action for a given URL or prompt upload against a profile with a category rule, a static filter, an override and a DLP sensor.

7. **N4-D3c Antivirus and IPS** — Describe/Configure · learn · 4 h · week 6 · NSE 4 domain 3 (objectives 3.4-3.5)
   - Key concepts:
     - [ ] Flow and proxy AV profiles, protocol options, event logging, common issues
     - [ ] IPS sensors and filters; IPS high-CPU causes
     - [ ] AI/ML DNS tunneling detection; extended SaaS database; blocking known exploits
   - Labs:
     - [ ] Apply AV and IPS to the LAN policy; test with the EICAR file and read the security log
   - Mastery check: Order the packet's path through policy, inspection and NAT, and say where a block appears in the logs.

8. **N4-D4 Routing and SD-WAN** — Configure · refresh · 5 h · week 7 · NSE 4 domain 4 (objectives 4.1-4.2)
   - Key concepts:
     - [ ] Static routes: distance vs priority; route redundancy and ECMP load balancing; reading the routing table
     - [ ] Route lookup order: policy routes, then SD-WAN rules, then ISDB routes, then the routing table; RPF drops
     - [ ] SD-WAN concepts, use cases, FortiGate configuration, routing behavior, link usage and quality status
     - [ ] Underlay bandwidth-based SD-WAN (8.0)
   - Commands: `get router info routing-table all`; `get router info routing-table database`; `config router static`; `config system sdwan`
   - Labs:
     - [ ] Two default routes over WAN1/WAN2 with equal distance and different priority; fail one; then repeat with SD-WAN
   - Mastery check: From `routing-table database`, explain which route is active and why each inactive one isn't.

9. **N4-D5 IPsec VPN** — Configure · refresh · 5 h · week 8 · NSE 4 domain 5 (objective 5.1)
   - Key concepts:
     - [ ] IKEv2 phase 1 and phase 2; route-based tunnels; the IPsec wizard; the IKE proposals 8.0 shows by default
     - [ ] Redundant VPN between two FortiGates; reading VPN logs; common tunnel issues
     - [ ] TLS 1.3-based VPN over TCP; quantum-safe IPsec (hybrid key exchange, PQC signatures)
   - Commands: `diagnose vpn ike gateway list`; `diagnose vpn tunnel list`; `diagnose debug application ike -1`; `get vpn ipsec tunnel summary`
   - Labs:
     - [ ] Site-to-site tunnel in tier 2 (the trial is low-encryption only); mismatch one phase 2 setting and read the IKE debug
   - Mastery check: Name the cause of a failed tunnel from `ike -1` output (phase 1 proposal, PSK, phase 2 selectors).

10. **N4-D1c HA and resource diagnostics** — Interpret · learn · 4 h · week 9 · NSE 4 domain 1 (objectives 1.3-1.4)
   - Key concepts:
     - [ ] FGCP settings, heartbeat, monitored interfaces, session synchronization, HA management interface
     - [ ] Primary election with override disabled vs enabled; cluster operation; cluster firmware upgrades
     - [ ] Diagnostics: physical/network problems, sniffer and debug flow, session table, high CPU/memory, conserve mode
   - Commands: `get system ha status`; `diagnose sys ha checksum cluster`; `diagnose sniffer packet any '<filter>' 4`; `diagnose sys top`
   - Labs:
     - [ ] HA in tier 2; otherwise read real `get system ha status` outputs and predict the primary
   - Mastery check: Given HA status output, state which unit is primary and what happens if a monitored port fails, with and without override.

11. **N4-D1d FortiGate in the cloud and FortiSASE** — Describe · learn · 3 h · week 10 · NSE 4 domain 1 (objectives 1.5-1.6)
   - Key concepts:
     - [ ] Public cloud threats; FortiGate VMs in AWS/Azure; FortiGate CNF; automation-ready configs
     - [ ] SASE architecture and FortiSASE components; SIA, SPA and SSA use cases; ZTNA integration; identity and tagging
   - Mastery check: For a remote-access or cloud scenario, pick FortiGate VM, CNF or FortiSASE and justify it in two sentences.

12. **NSE 4 review and exam** (weeks 10-11, 5 h).
   - Run two timed practice runs built from your cards and the official sample questions: the first in week 10, the second in week 11.
   - Remediate the weakest domain.
   - Sit NSE 4 - FortiOS 8.0 Administrator by 2027-02-28.
   - Use legitimate practice material only: braindumps break Pearson VUE's candidate agreement and can void the certification.

13. **S1a SD-WAN architecture, members, zones and DIA** — Configure · learn · 8 h · week 12 · NSE 5 domain 1 (objectives 1.1-1.2)
   - Key concepts:
     - [ ] SD-WAN concepts, components, use cases; DIA topologies, design recommendations, setup wizard
     - [ ] Underlay and overlay members; zones; zones in static routes and rules
     - [ ] Traffic distribution and member health; widgets, traffic logs and events
   - Commands: `config system sdwan` / `config members` / `config zone`; `diagnose sys sdwan member`; `get router info routing-table all`
   - Labs:
     - [ ] Turn the 7.6 box into DIA SD-WAN: two WAN members, one zone, one policy, one default route; watch sessions spread
   - Mastery check: From blank SD-WAN config, build DIA in under 15 minutes within the trial's limits and explain each object.

14. **S1b Health checks** — Configure · learn · 8 h · week 13 · NSE 5 domain 1 (objective 1.3)
   - Key concepts:
     - [ ] Performance SLAs: active vs passive monitoring, SLA targets, member status and performance
     - [ ] Member state change actions and transition timers; advanced SLA settings
     - [ ] ICMP probes that carry SLA information to a hub
   - Commands: `config health-check`; `diagnose sys sdwan health-check`; `diagnose sys sdwan intf-sla-log <port>`
   - Labs:
     - [ ] Add latency and loss to WAN1 with `tc netem`; watch SLA state change and traffic move
   - Mastery check: Given health-check output, say which members meet each SLA and which member new sessions will use.

15. **S2 Rules, routing and sessions** — Configure/Troubleshoot · learn · 8 h · weeks 14-15 · NSE 5 domain 2 (objectives 2.1-2.3)
   - Split: week 14 covers rules, strategies and member selection; week 15 covers routing, sessions and the mastery check.
   - Key concepts:
     - [ ] Rule objectives and strategies (manual, best quality, lowest cost SLA); matching criteria; internet services as destinations
     - [ ] The implicit rule; load balancing; quality metrics; priority advantage; SLA target maps; `minimum-sla-meet-members`
     - [ ] Routing: policy routes, route lookup, member and zone static routes, member probe routes, local-out traffic
     - [ ] Sessions: protocol states, common flags, reevaluation and its triggers, routing changes in SNAT sessions
   - Commands: `config service`; `diagnose sys sdwan service` (newer builds split it into service4/service6; check on your VM); `diagnose sys session list`; `diagnose debug flow`
   - Labs:
     - [ ] One rule per strategy for different traffic; degrade links and record which member each flow takes and why
   - Mastery check: For any flow, name the rule matched, the member chosen and the reason, from `service` output and debug flow, before testing.

16. **S4 Centralized management with FortiManager** — Explain/Configure · learn · 4 h · week 16 · NSE 5 domain 3 (objective 3.1)
   - Key concepts:
     - [ ] FortiManager basics and SD-WAN features; the SD-WAN Manager in 7.6
     - [ ] SD-WAN templates, SD-WAN settings, metadata variables, templates and template groups
   - Labs:
     - [ ] Onboard FortiGates to FortiManager (tier 2, or the FortiManager-VM trial) and push one SD-WAN template that uses metadata variables
   - Mastery check: Explain which settings a template and its metadata variables produce on each device, and predict the install preview before running it.

17. **S3 Visibility and troubleshooting** — Troubleshoot · learn · 5 h · week 17 · NSE 5 domain 3 (objectives 3.2-3.3)
   - Key concepts:
     - [ ] Method: member state → SLA state → rule match → route → policy → session
     - [ ] SD-WAN widgets, traffic logs and events; diagnose command map
   - Labs:
     - [ ] 8 fault tickets: wrong zone in policy, missing route, health-check server unreachable, rule order, wrong strategy, stale sessions, member down, SLA too strict
   - Mastery check: Resolve an unknown SD-WAN fault in under 10 minutes using CLI evidence only.

18. **NSE 5 review and exam** (week 18, 5 h).
   - Run timed practice runs and re-drill the weakest step.
   - Sit NSE 5 - SD-WAN 7.6 Core Administrator by 2027-04-18.

## Cut list

- FortiClient EMS and FortiAuthenticator configuration: SASE-track NSE 5 material. FortiSASE stays at NSE 4 concept depth only.
- SD-WAN Enterprise Administrator / NSE 7 architect depth (ADVPN and ADVPN 2.0, hub-and-spoke BGP design, overlay orchestrator): not in the SD-WAN Core objectives. It belongs to the next course, toward NSE 7.
- Dynamic routing (OSPF/BGP) on FortiGate: the NSE 4 routing domain is static routing and SD-WAN only.
- NSE 4 FortiOS 7.6 Administrator exam and 7.6-only NSE 4 prep: replaced by the 8.0 exam. The 7.6 exam retires 2027-02-28; that does not affect this plan, which sits the 8.0 exam.
- FCSS - SD-WAN 7.4 Architect and older "NSE 7 SD-WAN 7.2" prep: retired names and blueprints from the 2025 program.
- FortiOS 7.0/7.2-era NSE 4 videos and books: wrong defaults, and missing the 8.0 topics.
- SSL VPN: the NSE 4 VPN domain is IPsec only.
- Agentic AI/MCP protocol features: new in 8.0 but not in the exam objectives.
- FortiOS REST API and Ansible automation: useful later for NetDevOps, not tested here.
- Braindump "actual questions" sites: they break the exam agreement and teach answers, not the product.

## Unaided

- Reading `diagnose debug flow` output to name the policy matched (or the deny) and the NAT applied: the closed-book NSE 4 exam tests it, and it is the first move on any firewall ticket after the return to network engineering.
- Building from a blank CLI the initial configuration (Week 1 check) and a DIA SD-WAN (Week 12 check), CLI only, against the clock: the destination counts those timed checks, and a returning network engineer configures a FortiGate with no assistant at hand.
- Diagnosing a failed IPsec tunnel from IKE debug output: the closed-book NSE 4 VPN domain tests it, and tunnel faults are routine work in network engineering.
- Predicting SD-WAN rule and member selection for a flow before testing: it is the core of the closed-book NSE 5 traffic-control domain (35-45%) and of SD-WAN design work in network engineering.

## Milestones

- Week 0 (2026-12-07) — Accounts, courses, objective cards, lab build and 8.0 trial test. Level: apply. Done when: FortiCloud and Training Institute accounts exist; every objectives.md line is a card; the 8.0 trial result is recorded and the fallback chosen; the lab FortiGate boots, its GUI opens from another device, and the LAN client reaches it; tier 2 decision made; baseline quiz logged.
- Week 1 (2026-12-14) — Initial configuration. Level: apply. Done when: N4-D1a: From a factory-reset VM, reach a working LAN with DHCP and safe admin access in under 20 minutes using CLI only.
- Week 2 (2026-12-21) — Light week (holidays): firewall policy matching and tags. Level: understand. Done when: N4-D2a: given a policy list and a packet's fields, name the first policy that matches, or the implicit deny.
- Week 3 (2026-12-28) — Light week (holidays): SNAT, DNAT and debug flow. Level: understand. Done when: N4-D2a: From a debug flow trace, name the policy ID matched (or the deny) and the NAT applied.
- Week 4 (2027-01-04) — Authentication, SSO and logging. Level: understand. Done when: N4-D2b: explain a user-policy match from the auth list and debug flow. N4-D1b: given a log line, name its type, policy and why it was logged.
- Week 5 (2027-01-11) — SSL inspection, web filtering, application control, GenAI DLP. Level: analyze. Done when: N4-D3a: diagnose a certificate warning caused by inspection. N4-D3b: predict the action for a URL or prompt upload against a mixed profile.
- Week 6 (2027-01-18) — AV and IPS. Level: understand. Done when: N4-D3c: order the packet path through policy, inspection and NAT.
- Week 7 (2027-01-25) — Routing and SD-WAN. Level: understand. Done when: N4-D4: explain active vs inactive routes from routing-table database.
- Week 8 (2027-02-01) — IPsec VPN. Level: analyze. Done when: N4-D5: name the cause of a failed tunnel from ike debug.
- Week 9 (2027-02-08) — HA and diagnostics; book NSE 4. Level: analyze. Done when: N4-D1c: name the HA primary and the failover outcome from status output. NSE 4 exam booked for week 11.
- Week 10 (2027-02-15) — Cloud and FortiSASE; first NSE 4 practice run. Level: evaluate. Done when: N4-D1d: cloud/SASE scenario choices justified. First timed practice run scored and its weakest domain named.
- Week 11 (2027-02-22) — NSE 4 review and exam. Level: evaluate. Done when: Two timed practice runs at or above 80%; NSE 4 - FortiOS 8.0 Administrator passed by 2027-02-28.
- Week 12 (2027-03-01) — SD-WAN architecture, members, zones, DIA. Level: apply. Done when: S1a: DIA SD-WAN built from blank config in under 15 minutes, each object explained.
- Week 13 (2027-03-08) — Health checks. Level: apply. Done when: S1b: from health-check output, name the members meeting each SLA and where new sessions go.
- Week 14 (2027-03-15) — SD-WAN rules and strategies. Level: apply. Done when: S2: for a flow, name the rule matched and the member its strategy picks, from `service` output.
- Week 15 (2027-03-22) — SD-WAN routing and sessions. Level: apply. Done when: S2: predict rule, member and reason for any flow before testing, then confirm from CLI.
- Week 16 (2027-03-29) — FortiManager templates; book NSE 5. Level: analyze. Done when: S4: template and metadata-variable output predicted before install. NSE 5 exam booked for week 18.
- Week 17 (2027-04-05) — SD-WAN troubleshooting. Level: analyze. Done when: S3: unknown SD-WAN fault resolved in under 10 minutes from CLI evidence.
- Week 18 (2027-04-12) — NSE 5 review and exam. Level: apply. Done when: NSE 5 - SD-WAN 7.6 Core Administrator passed by 2027-04-18; NSE 5 in Secure Networking shows on Credly.
