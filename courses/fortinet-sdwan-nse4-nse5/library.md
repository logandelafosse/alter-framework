---
topic: fortinet-sdwan-nse4-nse5
milestone: Course-wide ground truth (weeks 0-12); the Librarian can add per-milestone sources below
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

- title: Official exam page — NSE 4 FortiOS Administrator (7.6 and 8.0)
  kind: primary-doc
  url: https://training.fortinet.com/local/staticpage/view.php?page=fortios_administrator_exam
  authority: Fortinet's own exam page; public, no login. Lists format, domain weights, every sub-objective, and the 7.6 retirement date (2027-02-28).
  use: Scope checklist for weeks 1-7; read only the FortiOS 7.6 tab.
  ignore: The 8.0 tab unless the exam date slips past 2027-02-28.

- title: Official exam page — NSE 5 SD-WAN 7.6 Core Administrator
  kind: primary-doc
  url: https://training.fortinet.com/local/staticpage/view.php?page=sd-wan_core_administrator_exam
  authority: Fortinet's own exam page; public, no login. Lists format, domain weights and every sub-objective.
  use: Scope checklist for weeks 8-12.
  ignore: The FortiSASE and SD-WAN Core exam page, which is the SASE-track exam.

- title: Fortinet Training Institute — FortiGate Administrator and SD-WAN Core Administrator (self-paced) and official exam descriptions
  kind: course
  url: https://training.fortinet.com
  authority: The vendor's official self-paced courses (free) and course pages.
  use: Primary video/lesson source for every step; take the FortiOS 7.6 version of the administrator course (the library now defaults to 8.0); use official sample questions in weeks 7 and 12.
  ignore: Courses for other NSE 5/6 exams (FortiSwitch, FortiManager admin, FortiSASE) until after this course.

- title: FortiOS 7.6 documentation (Administration Guide, SD-WAN section, CLI Reference, Release Notes)
  kind: primary-doc
  url: https://docs.fortinet.com/product/fortigate/7.6
  authority: Vendor documentation for the exact version both exams test.
  use: Look up every command and default you drill; read the SD-WAN chapters (members, zones, performance SLA, rules, troubleshooting) during weeks 8-11 and the 7.6.0 release notes for SSL VPN status.
  ignore: Docs for 7.0/7.2/7.4 and 8.0 — defaults and commands differ; always check the version selector.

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
  use: Week 0 lab build and week 11 FortiManager SD-WAN templates; check the 7.6 version of the guide for any change.
  ignore: Paid add-on licensing.

- title: Fortinet on-demand labs within self-paced courses
  kind: primary-doc
  url: https://helpdesk.training.fortinet.com/support/solutions/articles/73000524103
  authority: Fortinet Training Institute's own explanation of how lab access is bought and granted inside the free self-paced courses.
  use: Tier 2 lab decision before week 8 (full-licensed HA, overlay and FortiManager labs).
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
  use: Week 0 and week 9: copy the impairment approach for SLA labs.
  ignore: The rest of the paid catalog for now.

- title: Fortinet Community Technical Tips
  kind: primary-doc
  url: https://community.fortinet.com
  authority: Articles written by Fortinet support staff with real debug output.
  use: Real `diagnose` output samples for HA, IPsec and SD-WAN troubleshooting practice.
  ignore: Unanswered forum threads; treat only staff-authored Technical Tips as ground truth.

- title: Pearson VUE — Fortinet exams
  kind: tool
  url: https://www.pearsonvue.com/us/en/fortinet.html
  authority: Fortinet's exam delivery partner.
  use: Book NSE 4 in week 6 and NSE 5 in week 11; check online-proctoring requirements in advance.
  ignore: Non-Fortinet exam pages.

## Ignore

- Braindump and "actual exam questions" sites (they dominate search results for these exam codes): they break the candidate agreement, can void the certification, and teach memorized answers.
- FCSS SD-WAN 7.4 Architect, "NSE 7 SD-WAN 7.2" and FCP-era prep: retired names and blueprints from before the 2025-2026 restructuring.
- NSE 5 FortiSASE and SD-WAN Core Administrator material: SASE track, needs a FortiSASE tenant.
- YouTube "pass NSE 4 in a week" content as a primary source; use it only to unstick a specific question, then confirm in the 7.6 docs.
