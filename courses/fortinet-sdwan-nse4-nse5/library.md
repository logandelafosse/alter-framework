---
topic: fortinet-sdwan-nse4-nse5
milestone: Course-wide ground truth (weeks 0-18); the Librarian can add per-milestone sources below
---

## Sources

- title: Fortinet NSE Certification Program update (levels, tracks, prerequisites as of 2026-07-15)
  kind: primary-doc
  url: https://www.fortinet.com/nse-training/training-program-update
  authority: Fortinet's own page defining NSE 1-8, the four tracks, which exams count toward NSE 5 Secure Networking, and recertification rules.
  use: Week 0: confirm the path (NSE 4 then NSE 5 SD-WAN Core Administrator) is unchanged before booking; re-check before each exam.
  ignore: Industry certifications and NSE 8 sections for now.

- title: Exam prices and recertification assessments after July 15, 2026 (Fortinet Training Institute help desk)
  kind: primary-doc
  url: https://helpdesk.training.fortinet.com/support/solutions/articles/73000671071
  authority: Fortinet Training Institute's own pricing article.
  use: Budget: NSE 4-6 exams are $200 each; NSE 7 exams $400.
  ignore: Voucher policy details unless buying vouchers in bulk.

- title: Official exam page — NSE 4 FortiOS Administrator (8.0 and 7.6)
  kind: primary-doc
  url: https://training.fortinet.com/local/staticpage/view.php?page=fortios_administrator_exam
  authority: Fortinet's own exam page; public, no login. Lists format, domain weights and every sub-objective.
  use: Scope checklist for weeks 1-11; read the FortiOS 8.0 tab. objectives.md maps each sub-objective to a doc page.
  ignore: The 7.6 tab (retires 2027-02-28; not this course's exam).

- title: Official exam page — NSE 5 SD-WAN 7.6 Core Administrator
  kind: primary-doc
  url: https://training.fortinet.com/local/staticpage/view.php?page=sd-wan_core_administrator_exam
  authority: Fortinet's own exam page; public, no login. Lists format, domain weights and every sub-objective.
  use: Scope checklist for weeks 12-18.
  ignore: The FortiSASE and SD-WAN Core exam page, which is the SASE-track exam.

- title: Fortinet Training Institute — FortiGate Administrator and SD-WAN Core Administrator (self-paced) and official exam descriptions
  kind: course
  url: https://training.fortinet.com
  authority: The vendor's official self-paced courses (free) and course pages.
  use: Primary video/lesson source for every step; take the FortiOS 8.0 Administrator course and the SD-WAN Core Administrator course (7.6); use official sample questions in weeks 10-11 and 18.
  ignore: Courses for other NSE 5/6 exams (FortiSwitch, FortiManager admin, FortiSASE) until after this course.

- title: FortiOS 8.0 documentation (Administration Guide, New Features, CLI Reference, Troubleshooting Cheat Sheet)
  kind: primary-doc
  url: https://docs.fortinet.com/product/fortigate/8.0
  authority: Vendor documentation for the version the NSE 4 exam tests (FortiOS 8.0.0).
  use: Weeks 1-11; follow the per-objective links in objectives.md. The New Features guide covers the 8.0-only exam items (GenAI app control, AI/ML DNS, TLS 1.3 VPN, PQC, underlay bandwidth SD-WAN).
  ignore: Features not in objectives.md (agentic AI/MCP, FortiExtender, wireless).

- title: FortiOS 7.6 documentation (Administration Guide SD-WAN chapters, SD-WAN Concept Guide, SD-WAN Architecture for Enterprise)
  kind: primary-doc
  url: https://docs.fortinet.com/product/fortigate/7.6
  authority: Vendor documentation for the version the NSE 5 SD-WAN Core exam tests.
  use: Weeks 12-18; follow the per-objective links in objectives.md, especially the SD-WAN troubleshooting pages (workflow, command map, failure patterns, diagnose examples).
  ignore: ADVPN, ADVPN 2.0 and multi-PoP design pages (NSE 7 material).

- title: FortiManager 7.6 Administration Guide — SD-WAN templates and SD-WAN Manager
  kind: primary-doc
  url: https://docs.fortinet.com/document/fortimanager/7.6.1/administration-guide/526348
  authority: Vendor documentation for the FortiManager version the NSE 5 exam tests.
  use: Week 16: templates, metadata variables, template groups.
  ignore: Overlay orchestrator and ADVPN templates beyond what the exam lists.

- title: FortiSASE Concept Guide and Architecture Guide
  kind: primary-doc
  url: https://docs.fortinet.com/document/fortisase/7.4.0/concept-guide
  authority: Fortinet's own description of SASE components and FortiSASE use cases.
  use: Week 10 (NSE 4 objective 1.6) at concept depth.
  ignore: FortiSASE provisioning and licensing detail (SASE-track exam).

- title: Permanent trial mode for FortiGate-VM
  kind: primary-doc
  url: https://docs.fortinet.com/document/fortigate/7.4.6/administration-guide/441460
  authority: Fortinet's own statement of the trial license limits (one per account, 1 vCPU/2 GB, low encryption, three interfaces/policies/routes).
  use: Week 0 lab build; design each lab to fit these limits.
  ignore: Paid VM licensing pages unless you decide to buy a license.

- title: FortiManager-VM trial license
  kind: primary-doc
  url: https://docs.fortinet.com/document/fortimanager-private-cloud/7.0.0/kvm-administration-guide
  authority: Fortinet's KVM guide stating the free, non-expiring FortiManager-VM trial (3 devices/VDOMs, 3 ADOMs, no services).
  use: Week 0 lab build and week 16 FortiManager SD-WAN templates; check the 7.6 version of the guide for any change.
  ignore: Paid add-on licensing.

- title: Fortinet on-demand labs within self-paced courses
  kind: primary-doc
  url: https://helpdesk.training.fortinet.com/support/solutions/articles/73000524103
  authority: Fortinet Training Institute's own explanation of how lab access is bought and granted inside the free self-paced courses.
  use: Tier 2 lab decision before week 1 (full-licensed HA, overlay and FortiManager labs).
  ignore: Instructor-led course pricing.

- title: containerlab Fortinet FortiGate kind
  kind: tool
  url: https://containerlab.dev/manual/kinds/fortinet_fortigate
  authority: The containerlab project's own page for its FortiGate integration, including the tested version.
  use: Only if you want FortiGate inside the CCNA containerlab topology; note it is tested with 7.0.14 and 7.2+ needs a license and internet.
  ignore: Using it as the primary 7.6 lab before tier 1 works on plain KVM.

- title: Building a Fortinet SD-WAN Lab (CBT Nuggets, Keith Barker, free)
  kind: video
  url: https://www.cbtnuggets.com/it-training/fortinet-training/fortinet-sd-wan/building-a-fortinet-sd-wan-lab
  authority: Free walkthrough by a long-time network instructor of a FortiGate + FortiManager SD-WAN lab with injected delay, jitter and loss.
  use: Week 0 and week 13: copy the impairment approach for SLA labs.
  ignore: The rest of the paid catalog for now.

- title: Fortinet Community Technical Tips
  kind: primary-doc
  url: https://community.fortinet.com/fortigate-3/troubleshooting-tip-fortigate-session-table-information-98621
  authority: Articles written by Fortinet support staff with real debug output (this one explains session states such as may_dirty and dirty; objectives.md links the rest).
  use: Real `diagnose` output samples for HA, IPsec and SD-WAN troubleshooting practice.
  ignore: Unanswered forum threads; treat only staff-authored Technical Tips as ground truth.

- title: Pearson VUE — Fortinet exams
  kind: tool
  url: https://www.pearsonvue.com/us/en/fortinet.html
  authority: Fortinet's exam delivery partner.
  use: Book NSE 4 in week 9 and NSE 5 in week 16; check online-proctoring requirements in advance.
  ignore: Non-Fortinet exam pages.

## Ignore

- Braindump and "actual exam questions" sites (they dominate search results for these exam codes): they break the candidate agreement, can void the certification, and teach memorized answers.
- FCSS SD-WAN 7.4 Architect, "NSE 7 SD-WAN 7.2" and FCP-era prep: retired names and blueprints from before the 2025-2026 restructuring.
- NSE 5 FortiSASE and SD-WAN Core Administrator material: SASE track, needs a FortiSASE tenant.
- YouTube "pass NSE 4 in a week" content as a primary source; use it only to unstick a specific question, then confirm in the 7.6 docs.
