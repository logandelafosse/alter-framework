---
topic: ccna-200-301-v2
milestone: Course-wide ground truth (weeks 0-25); the Librarian can add per-milestone sources below
---

## Sources

- title: Implementing and Administering Cisco Solutions (200-301 CCNA) v2.0 Exam Topics
  kind: primary-doc
  url: https://learningcontent.cisco.com/documents/marketing/exam-topics/200-301_CCNA_v2.0_Exam_Topics_PDF.pdf
  authority: Cisco's official blueprint; it defines what the exam can test and at what depth (the verb on each topic).
  use: The scope checklist for every week; re-read a topic's exact wording before starting it and again before its mastery check.
  ignore: Third-party "what's changed" summaries once you have this; they paraphrase it and sometimes get it wrong.

- title: CCNA 200-301 Official Cert Guide, Volumes 1 and 2 (Wendell Odom, Cisco Press)
  kind: textbook
  url: https://www.ciscopress.com/promotions/new-cisco-certifications-142035
  authority: Cisco Press's official study text for the exam, written by the long-time author of the CCNA guides.
  use: Primary reading for each topic's concepts; confirm the edition or digital update is mapped to v2.0 before buying.
  ignore: Chapters on topics in this curriculum's cut list (QoS, NTP config, REST/JSON, Terraform, WLC GUI).

- title: Cisco Modeling Labs
  kind: tool
  url: https://developer.cisco.com/modeling-labs/
  authority: Cisco's own network simulator running real IOS XE / IOL images, so command output matches the exam.
  use: Host the week-0 lab topology; every Configure/Troubleshoot topic is practiced here.
  ignore: Platform images and features outside the blueprint (NX-OS, IOS XR, SD-WAN nodes).

- title: containerlab
  kind: tool
  url: https://containerlab.dev/
  authority: Open-source, declarative lab orchestrator; topologies are YAML files you can version in git.
  use: Alternative or complement to CML, and an easy place to run the service containers (TACACS+, FreeRADIUS, DNS, rsyslog, SNMP manager).
  ignore: Non-Cisco NOS images for exam practice; they train the wrong syntax.

- title: Ansible cisco.ios collection documentation
  kind: primary-doc
  url: https://docs.ansible.com/ansible/latest/collections/cisco/ios/index.html
  authority: Official module reference for running commands and pushing config to IOS/IOS XE with Ansible.
  use: Topic 5.5: ios_command and ios_config modules, network_cli connection settings, inventory variables.
  ignore: Resource modules and advanced roles beyond running commands; CCNA only asks you to execute commands.

- title: RFC 4291 IP Version 6 Addressing Architecture
  kind: paper
  url: https://datatracker.ietf.org/doc/html/rfc4291
  authority: The IETF standard defining IPv6 address types and the modified EUI-64 interface identifier.
  use: Topic 1.4: read the address-type sections and Appendix A (EUI-64 derivation).
  ignore: Sections on multicast scope details beyond what 1.4 asks.

- title: RFC 4862 IPv6 Stateless Address Autoconfiguration
  kind: paper
  url: https://datatracker.ietf.org/doc/html/rfc4862
  authority: The IETF standard defining SLAAC and duplicate address detection.
  use: Topic 1.4: understand why SLAAC needs a /64 and how DAD works.
  ignore: Timer and edge-case sections.

- title: RFC 1918 Address Allocation for Private Internets
  kind: paper
  url: https://datatracker.ietf.org/doc/html/rfc1918
  authority: The IETF standard defining the private IPv4 ranges named in topic 1.3.
  use: Memorize the three ranges; short read.
  ignore: The historical rationale sections.

## Ignore

- v1.1-era practice exams and courses: wrong blueprint (they test dropped topics and miss the new troubleshooting-heavy ones).
- Exam "dumps": they won't help on performance-based troubleshooting questions and violate the Cisco certification agreement.
- Packet Tracer-only labs for v2.0 topics that need Ansible or full L2-security features.
- Forum threads and short-form video "CCNA in 30 days" content as a primary source; use them only to unstick a specific question, then confirm against the sources above.
