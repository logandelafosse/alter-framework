---
topic: fortinet-sdwan-nse4-nse5
destination: Hold the Fortinet NSE 5 certification in Secure Networking by 2027-03-07, by passing NSE 4 - FortiOS 7.6 Administrator by 2027-01-31 and NSE 5 - SD-WAN 7.6 Core Administrator by 2027-03-07, having passed every step's mastery check on a FortiGate lab.
baseline: Former network engineer (4 years, CCNA ~2016, Juniper JNCIS-SEC, so zone/policy firewalls and IPsec are familiar), then 6 years sales engineering, now a software engineer. No FortiOS-specific experience assumed; strong on Linux, scripting and reading debug output.
time_budget: 8 hours/week
---

Certification path (NSE program as restructured on 2026-07-15): **NSE 4** = pass the FortiOS Administrator exam. **NSE 5 in Secure Networking** = hold an active NSE 4 and pass one NSE 5 Secure Networking exam; this course uses SD-WAN Core Administrator. Each certification is valid two years. NSE 4-6 exams cost $200 each (USD, Pearson VUE). Next step after this course: **NSE 7 Secure Networking Architect** ($400; recommended training includes SD-WAN Enterprise Administrator), which needs NSE 4 + NSE 5 in the same track.

Why the Secure Networking track and not SASE: the SASE-track NSE 5 exam (FortiSASE and SD-WAN Core Administrator) also tests FortiSASE, FortiClient and FortiAuthenticator, which you can't lab without a FortiSASE tenant.

Official exam facts (public exam pages on training.fortinet.com, read 2026-12-07):

- **NSE 4 - FortiOS 7.6 Administrator**: 100 minutes, 50-55 questions, pass/fail, FortiOS 7.6.0. **Available until 2027-02-28**, then only the FortiOS 8.0 version remains, so the 2027-01-31 target has four weeks of slack and no more. Domains: Deployment and system configuration 20-25% (includes FGCP HA, diagnostics, FortiGate VMs in the cloud and FortiSASE concepts); Firewall policies and authentication 20-25% (includes FSSO); Content inspection 25-30%; Routing 10-15% (static routing and SD-WAN only); VPNs 10-15% (IPsec only).
- **NSE 5 - SD-WAN 7.6 Core Administrator**: 60-70 minutes, 30-35 questions, pass/fail, FortiOS 7.6 and FortiManager 7.6. Domains: SD-WAN architecture and concepts 15-25%; Traffic control, rules and routing 35-45%; Centralized management, visibility and troubleshooting 35-45%. FortiManager templates and CLI troubleshooting are a large share, which is why the on-demand labs matter for weeks 8-11.

Step IDs: N4-D1..D5 follow the NSE 4 domains; S1..S4 follow the NSE 5 SD-WAN Core sub-objectives (S1 architecture, members, zones and health checks; S2 rules, routing and sessions; S3 visibility and troubleshooting; S4 centralized management).

Tiers: **refresh** = known concept, new FortiOS syntax · **learn** = new · **leverage** = software background gives a head start.

Daily habits: 15 min spaced-repetition review (cards generated from each step's key concepts); every lab ends with a 'break it, then fix it' pass diagnosed only with `diagnose debug flow`, `diagnose sniffer packet` and the session table; keep every lab config as a text backup in `outputs/`.

## Lab tooling

Three tiers, cheapest first. Week 0 sets up tier 1 and decides on tier 2.

1. **Free home lab.** FortiGate-VM 7.6 (KVM image from support.fortinet.com) with the permanent trial license: one VM per FortiCloud account, 1 vCPU / 2 GB, low encryption only, at most three interfaces, firewall policies and routes, no FortiGuard. Enough for NSE 4 single-box labs and a decentralized SD-WAN box (port1 WAN1, port2 WAN2, port3 LAN). Add a FortiManager-VM with its free permanent trial (3 devices); when both are trials, put FortiManager in low-encryption mode first. Run it on plain KVM/libvirt, Proxmox or GNS3, bridged to the CCNA lab's Linux hosts. Containerlab's `fortinet_fortigate` kind is only tested with 7.0.14 and needs a license plus internet for 7.2+, and users report 7.6.3/7.6.4 images failing to boot on EVE-NG Community, so don't start there. Use `tc netem` on the WAN links for latency, jitter and loss. Re-registering a rebuilt VM needs the old serial decommissioned in FortiCloud first. Untested idea worth an hour: the trial reports two VDOM licenses, which a community user used to build an ADVPN lab on one VM with VLANs.
2. **Fortinet on-demand labs.** The self-paced courses are free; lab access inside each course is bought separately (credit card in the course, or a reseller SKU — CDW lists 15 h at about $233 and 20 h at about $298). These labs are full-licensed and cover HA, hub-and-spoke overlays and FortiManager. Recommended for the SD-WAN Core Administrator course (weeks 8-11); optional for FortiGate Administrator.
3. **Hardware.** A desktop FortiGate (e.g. 40F/60F) that runs 7.6 has no 3-interface limit. Firmware downloads need an active support contract, so buy one already on 7.6. Only worth it if you'll keep using it for the NSE 7 path.

## Sequence

0. **Setup** (week 0). Create a FortiCloud account and enroll in the free self-paced FortiGate Administrator and SD-WAN Core Administrator courses on training.fortinet.com. Save the two official exam pages (see library) and turn each sub-objective into a card. Build tier 1 from *Lab tooling*: FortiGate-VM 7.6 on KVM/Proxmox/GNS3 with the permanent trial (port1 = WAN1, port2 = WAN2, port3 = LAN) bridged to the CCNA lab's Linux hosts, plus a FortiManager-VM trial. Spend one hour testing the two-VDOM idea. Decide on tier 2 (on-demand labs for SD-WAN Core) before week 8. Take a 20-question baseline quiz across the five NSE 4 domains.

1. **N4-D1a FortiGate deployment and system settings** — Configure · learn · 8 h · week 1 · NSE 4 domain 1
   - Key concepts:
     - [ ] Factory defaults, admin profiles and trusted hosts; GUI vs CLI; `config`/`edit`/`set`/`next`/`end`; `show` vs `get` vs `show full-configuration`
     - [ ] Interface roles, modes (static, DHCP, PPPoE), administrative access per interface, VLAN subinterfaces, zones
     - [ ] FortiGate as DHCP server and DNS settings; system time
     - [ ] Configuration backup/restore (encrypted vs plain), firmware upgrade path, revisions
     - [ ] VDOMs and Security Fabric at concept level
   - Commands: `get system status`; `show system interface`; `config system interface`; `config system dhcp server`; `execute backup config`; `execute ping` / `execute traceroute`
   - Labs:
     - [ ] Build the base box from the console: interfaces, admin access, LAN DHCP, DNS, a backup to your host
   - Mastery check: From a factory-reset VM, reach a working LAN with DHCP and safe admin access in under 20 minutes using CLI only.

2. **N4-D2a Firewall policies and NAT** — Configure · refresh · 6 h · week 2 · NSE 4 domain 2
   - Key concepts:
     - [ ] Policy match: incoming/outgoing interface, source, destination, service, schedule; top-down first match; implicit deny; policy IDs vs sequence
     - [ ] Address objects, groups, Internet Service Database (ISDB) objects
     - [ ] Source NAT: outgoing interface address vs IP pools (overload, one-to-one, fixed port range, port block allocation)
     - [ ] Destination NAT with virtual IPs and port forwarding; central NAT mode vs policy NAT
     - [ ] Session table basics and why existing sessions survive policy edits
   - Commands: `config firewall policy`; `config firewall vip`; `config firewall ippool`; `diagnose sys session list`; `diagnose debug flow trace start`
   - Labs:
     - [ ] Outbound PAT for the LAN, one VIP to a LAN server; then break the policy order and diagnose with debug flow
   - Mastery check: From a `diagnose debug flow` trace, name the policy ID matched (or the deny) and the NAT applied.

3. **N4-D2b Firewall authentication** — Configure · learn · 3 h · week 3 · NSE 4 domain 2
   - Key concepts:
     - [ ] Local users, remote servers (LDAP, RADIUS), user groups in policies
     - [ ] Active (captive portal) vs passive (FSSO) authentication; authentication timeouts
     - [ ] FSSO DC agent mode vs collector agent mode; common FSSO login issues; monitoring users in the GUI
   - Commands: `config user ldap`; `config user group`; `diagnose test authserver ldap <server> <user> <pw>`; `diagnose firewall auth list`
   - Labs:
     - [ ] Point the box at an LDAP container from the CCNA lab; require group membership for web access
   - Mastery check: Explain why a user did or didn't match a user-based policy from the auth list and debug flow.

4. **N4-D1b Logging and monitoring** — Configure · leverage · 3 h · week 3 · NSE 4 domain 1
   - Key concepts:
     - [ ] Log types (traffic, event, security) and severity; log locations (memory, disk, FortiAnalyzer, FortiCloud, syslog)
     - [ ] Per-policy traffic logging (security events vs all sessions) and its cost
   - Commands: `config log syslogd setting`; `execute log filter`; `execute log display`
   - Labs:
     - [ ] Send logs to the rsyslog container from the CCNA lab; trace one blocked session from log to policy
   - Mastery check: Given a log line, name its type, the policy that produced it and why it was logged.

5. **N4-D3a Certificates and SSL/SSH inspection** — Configure · learn · 3 h · week 4 · NSE 4 domain 3
   - Key concepts:
     - [ ] Certificate inspection (SNI/CN only) vs full (deep) inspection; the CA certificate clients must trust; exemptions
     - [ ] Flow-based vs proxy-based inspection modes and what each changes
   - Labs:
     - [ ] Turn on deep inspection for the LAN host, import the CA on the client, then exempt one category and compare logs
   - Mastery check: For a browser certificate warning, say whether inspection caused it and the fix.

6. **N4-D3b Web filtering and application control** — Configure · learn · 5 h · week 4 · NSE 4 domain 3
   - Key concepts:
     - [ ] FortiGuard categories, actions (allow, monitor, block, warning, authenticate), static URL filter, rating overrides
     - [ ] Application control sensors, application signatures, port-independent detection
     - [ ] Which features need a FortiGuard subscription (your trial VM has none) — read these from logs and docs, not live behavior
   - Labs:
     - [ ] Build web filter and application control profiles using static URL filters and local overrides; verify in logs
   - Mastery check: Predict the action for a given URL against a profile with a category rule, a static filter and an override.

7. **N4-D3c Antivirus, IPS and DoS** — Describe/Configure · learn · 4 h · week 5 · NSE 4 domain 3
   - Key concepts:
     - [ ] AV scan modes and what flow vs proxy can and can't catch
     - [ ] IPS sensors, signatures and filters, rate-based signatures; DoS policies evaluated before firewall policies
   - Labs:
     - [ ] Apply AV and IPS to the LAN policy; test with the EICAR file and read the security log
   - Mastery check: Order the packet's path through DoS, policy, inspection and NAT, and say where a block appears in the logs.

8. **N4-D4 Routing and SD-WAN basics** — Configure · refresh · 5 h · week 5 · NSE 4 domain 4
   - Key concepts:
     - [ ] Static routes: distance (between routes) vs priority (between same-distance routes); ECMP; blackhole routes
     - [ ] Route lookup order: policy routes, then SD-WAN rules, then ISDB routes, then the routing table
     - [ ] Reverse path forwarding (RPF) check and asymmetric routing drops
     - [ ] SD-WAN at NSE 4 depth: members, zones, a performance SLA, a manual rule
   - Commands: `get router info routing-table all`; `get router info routing-table database`; `config router static`; `config router policy`; `config system sdwan`
   - Labs:
     - [ ] Two default routes over WAN1/WAN2 with equal distance and different priority; fail one; then repeat with SD-WAN
   - Mastery check: From `routing-table database`, explain which route is active and why each inactive one isn't.

9. **N4-D5 IPsec VPN** — Configure · refresh · 5 h · week 6 · NSE 4 domain 5
   - Key concepts:
     - [ ] Route-based (interface mode) vs policy-based; IKEv1 vs IKEv2; phase 1 and phase 2 settings that must match; quick-mode selectors
     - [ ] Site-to-site vs dial-up; DPD; the static route and firewall policies the tunnel needs
     - [ ] Redundant VPN between two FortiGates; the IPsec wizard; reading VPN logs
   - Commands: `diagnose vpn ike gateway list`; `diagnose vpn tunnel list`; `diagnose debug application ike -1`; `get vpn ipsec tunnel summary`
   - Labs:
     - [ ] Site-to-site tunnel if your lab allows it (trial VM is low-encryption only; otherwise use the official lab); mismatch one phase 2 setting and read the IKE debug
   - Mastery check: Name the cause of a failed tunnel from `ike -1` output (phase 1 proposal, PSK, phase 2 selectors).

10. **N4-D1c High availability, diagnostics, cloud and FortiSASE concepts** — Interpret · learn · 4 h · week 6 · NSE 4 domain 1
   - Key concepts:
     - [ ] FGCP active-passive vs active-active; heartbeat and monitored interfaces; session pickup
     - [ ] Primary election order with override disabled vs enabled (monitored ports, HA uptime, priority, serial)
     - [ ] Diagnostic toolkit: debug flow, sniffer verbosity levels, session table, `diagnose sys top`, conserve mode
     - [ ] Cluster operation and cluster firmware upgrades
     - [ ] Describe-level: public cloud threats, FortiGate VMs in the cloud, FortiGate Cloud-Native Firewall (CNF); FortiSASE architecture and components
   - Commands: `get system ha status`; `diagnose sys ha checksum cluster`; `diagnose sniffer packet any '<filter>' 4`; `diagnose sys top`
   - Labs:
     - [ ] HA in the official lab or on hardware; otherwise read real `get system ha status` outputs and predict the primary
   - Mastery check: Given HA status output, state which unit is primary and what happens if a monitored port fails, with and without override.

11. **NSE 4 review and exam** (week 7). Two timed practice runs built from your own cards and the official sample questions, remediate the weakest domain, sit the exam by 2027-01-31. The 7.6 exam retires 2027-02-28; if you slip past that, you'd have to switch to the 8.0 exam, which adds GenAI/DLP, TLS 1.3 and quantum-safe IPsec topics. Use legitimate practice material only: braindumps break Pearson VUE's candidate agreement and can void the certification.

12. **S1a SD-WAN architecture, members, zones and DIA** — Configure · learn · 8 h · week 8 · SD-WAN Core setup
   - Key concepts:
     - [ ] Use cases: direct internet access (DIA), hybrid WAN, hub-and-spoke overlays; underlay vs overlay
     - [ ] Members and zones; why policies reference zones; the default `virtual-wan-link` zone
     - [ ] Implicit rule and its load-balancing methods (source IP, session, source-destination IP, spillover, volume)
     - [ ] The default route over the SD-WAN zone; gateway and priority per member
   - Commands: `config system sdwan` / `config members` / `config zone`; `diagnose sys sdwan member`; `get router info routing-table all`
   - Labs:
     - [ ] Turn the week-0 box into DIA SD-WAN: two WAN members, one zone, one policy, one default route; watch sessions spread per algorithm
   - Mastery check: From blank SD-WAN config, build DIA in under 15 minutes within the trial's 3-interface/3-policy/3-route limit and explain each object.

13. **S1b Performance SLAs** — Configure · learn · 8 h · week 9 · SD-WAN Core setup
   - Key concepts:
     - [ ] Health-check probes (ping, HTTP, DNS, TCP and others), servers, interval, failtime and recoverytime
     - [ ] SLA targets (latency ms, jitter ms, packet loss %) vs link dead/alive; how a member leaves and rejoins
     - [ ] Effect on routing: static routes removed for dead members (`update-static-route`)
   - Commands: `config health-check`; `diagnose sys sdwan health-check`; `diagnose sys sdwan intf-sla-log <port>`
   - Labs:
     - [ ] Add latency and loss to WAN1 with `tc netem` on the WAN link; watch SLA state change and traffic move
   - Mastery check: Given health-check output, say which members meet each SLA and which member new sessions will use.

14. **S2 SD-WAN rules and routing** — Configure/Troubleshoot · learn · 8 h · week 10 · SD-WAN Core rules and routing
   - Key concepts:
     - [ ] Rule match criteria: source, destination address, ISDB, application, user/group; top-down evaluation
     - [ ] Strategies: manual, best quality, lowest cost (SLA), maximize bandwidth (SLA); what each does when no member qualifies
     - [ ] Rules need a valid route on the chosen member; falling through to the implicit rule
     - [ ] Sessions: protocol states, common session flags, session reevaluation and its triggers; controlling routing changes in SNAT sessions
     - [ ] Priority advantage for higher-priority members, SLA target maps, the minimum-SLA-meet-members parameter; local-out traffic and member probe routes
   - Commands: `config service`; `diagnose sys sdwan service` (newer builds split it into service4/service6 — check on your VM); `diagnose sys session list`; `diagnose debug flow`
   - Labs:
     - [ ] One rule per strategy for different traffic; degrade links and record which member each flow takes and why
   - Mastery check: For any flow, name the rule matched, the member chosen and the reason, from `service` output and debug flow, before testing.

15. **S4 Centralized management with FortiManager** — Explain/Configure · learn · 4 h · week 11 · SD-WAN Core centralized management
   - Key concepts:
     - [ ] FortiManager basics and SD-WAN features: device onboarding, SD-WAN templates, SD-WAN settings, metadata variables, templates and template groups; install preview
     - [ ] Overlay links as SD-WAN members at concept level (the exam names underlay and overlay members; ADVPN design is NSE 7 material)
   - Labs:
     - [ ] Onboard two FortiGates to FortiManager (official labs, or the FortiManager-VM trial with your VM) and push one SD-WAN template that uses metadata variables to both
   - Mastery check: Explain which settings a template and its metadata variables produce on each device, and predict the install preview before running it.

16. **S3 SD-WAN troubleshooting and operations** — Troubleshoot · learn · 5 h · week 11 · SD-WAN Core troubleshooting
   - Key concepts:
     - [ ] Method: member state → SLA state → rule match → route → policy → session
     - [ ] SD-WAN widgets, traffic logs and events for SLA and member changes
   - Labs:
     - [ ] 8 fault tickets: wrong zone in policy, missing route, health-check server unreachable, rule order, wrong strategy, stale sessions, member down, SLA too strict
   - Mastery check: Resolve an unknown SD-WAN fault in under 10 minutes using CLI evidence only.

17. **NSE 5 review and exam** (week 12). Timed practice runs, re-drill the weakest step, sit NSE 5 - SD-WAN 7.6 Core Administrator by 2027-03-07.

## Cut list

- FortiSASE, FortiClient EMS and FortiAuthenticator — SASE-track material; not on the Secure Networking NSE 5 exam.
- SD-WAN Enterprise Administrator / NSE 7 architect depth (ADVPN and ADVPN 2.0, hub-and-spoke BGP design, overlay orchestrator) — not in the SD-WAN Core objectives; next course, toward NSE 7.
- Dynamic routing (OSPF/BGP) on FortiGate — the NSE 4 7.6 routing domain is static routing and SD-WAN only.
- FortiOS 8.0-only topics (GenAI/DLP, TLS 1.3 negotiation, quantum-safe IPsec) — only if you have to take the 8.0 exam.
- FCSS - SD-WAN 7.4 Architect and older "NSE 7 SD-WAN 7.2" prep — retired names and blueprints from the 2025 program.
- FortiOS 7.0/7.2-era NSE 4 videos and books — wrong defaults and missing 7.6 SD-WAN changes.
- SSL VPN — the NSE 4 7.6 VPN domain is IPsec only.
- Deep FortiGuard subscription behavior you can't reproduce on a trial VM — learn it from docs and log samples.
- FortiOS REST API and Ansible automation — useful later for NetDevOps, not tested here.
- Braindump "actual questions" sites — they break the exam agreement and teach answers, not the product.

## Milestones

- Week 0 (2026-12-07) — Accounts, courses, exam descriptions, trial FortiGate-VM lab, lab plan for HA/overlays. Done when: FortiCloud and Training Institute accounts exist; both official exam pages are saved to library notes; FortiGate-VM 7.6 boots with the trial license and pings the CCNA lab hosts; HA/overlay lab source decided; baseline quiz logged.
- Week 1 (2026-12-14) — FortiGate deployment and system settings. Done when: N4-D1a: From a factory-reset VM, reach a working LAN with DHCP and safe admin access in under 20 minutes using CLI only.
- Week 2 (2026-12-21) — Light week (holidays): firewall policies and NAT. Done when: N4-D2a: From a debug flow trace, name the policy ID matched (or the deny) and the NAT applied.
- Week 3 (2026-12-28) — Light week (holidays): authentication, logging and monitoring. Done when: N4-D2b: explain a user-policy match from the auth list and debug flow. N4-D1b: given a log line, name its type, policy and why it was logged.
- Week 4 (2027-01-04) — SSL inspection, web filtering, application control. Done when: N4-D3a: diagnose a certificate warning caused by inspection. N4-D3b: predict the action for a URL against a mixed profile.
- Week 5 (2027-01-11) — AV, IPS, DoS; routing and SD-WAN basics. Done when: N4-D3c: order the packet path through DoS, policy, inspection and NAT. N4-D4: explain active vs inactive routes from routing-table database.
- Week 6 (2027-01-18) — IPsec VPN, HA and diagnostics; book NSE 4. Done when: N4-D5: name the cause of a failed tunnel from ike debug. N4-D1c: name the HA primary and the failover outcome from status output. NSE 4 exam booked for week 7.
- Week 7 (2027-01-25) — NSE 4 review and exam. Done when: Two timed practice runs at or above 80%; NSE 4 - FortiOS 7.6 Administrator passed by 2027-01-31.
- Week 8 (2027-02-01) — SD-WAN architecture, members, zones, DIA. Done when: S1a: DIA SD-WAN built from blank config in under 15 minutes, each object explained.
- Week 9 (2027-02-08) — Performance SLAs. Done when: S1b: from health-check output, name the members meeting each SLA and where new sessions go.
- Week 10 (2027-02-15) — SD-WAN rules and routing. Done when: S2: predict rule, member and reason for any flow before testing, then confirm from CLI.
- Week 11 (2027-02-22) — FortiManager templates, troubleshooting; book NSE 5. Done when: S4: template and metadata-variable output predicted before install. S3: unknown SD-WAN fault resolved in under 10 minutes from CLI evidence. NSE 5 exam booked for week 12.
- Week 12 (2027-03-01) — NSE 5 review and exam. Done when: NSE 5 - SD-WAN 7.6 Core Administrator passed by 2027-03-07; NSE 5 in Secure Networking shows on Credly.
