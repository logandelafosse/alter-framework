---
topic: fortinet-sdwan-nse4-nse5
purpose: Every exam objective from the two official exam pages, each mapped to public Fortinet documentation. Built 2026-12-07.
---

# Exam objectives → official Fortinet sources

Objectives are paraphrased from the public exam pages. Re-read the pages before each exam, because Fortinet edits them:

- NSE 4 - FortiOS 8.0 Administrator: https://training.fortinet.com/local/staticpage/view.php?page=fortios_administrator_exam (use the 8.0 tab)
- NSE 5 - SD-WAN 7.6 Core Administrator: https://training.fortinet.com/local/staticpage/view.php?page=sd-wan_core_administrator_exam

Source rules:

- **Docs** = docs.fortinet.com (Administration Guide, New Features, architecture guides). This is the ground truth.
- **KB** = Fortinet Community *Technical Tip* / *Troubleshooting Tip* articles written by Fortinet staff. Use them for real CLI output. Use the "Scope" line to check that the version applies.
- Links point to the exact version where the page was found. Fortinet keeps the same page ID across versions. If a link is older than the exam version, switch the version selector on the page (8.0 for NSE 4, 7.6 for NSE 5) and read that copy.
- **GAP** = no public Fortinet page found for that sub-item yet. Learn it from the official course and confirm it in the CLI Reference.

Always-open references:

- FortiOS 8.0 CLI Reference: https://docs.fortinet.com/document/fortigate/8.0.0/cli-reference
- FortiOS 8.0 CLI Troubleshooting Cheat Sheet: https://docs.fortinet.com/document/fortigate/8.0.0/cli-troubleshooting-cheat-sheet
- FortiOS 8.0 Log Message Reference: https://docs.fortinet.com/document/fortigate/8.0.3/fortios-log-message-reference
- FortiOS 8.0 Best Practices: https://docs.fortinet.com/document/fortigate/8.0.0/best-practices
- FortiOS 7.6 CLI Reference: https://docs.fortinet.com/document/fortigate/7.6.9/cli-reference
- FortiOS 7.6 CLI Troubleshooting Cheat Sheet: https://docs.fortinet.com/document/fortigate/7.6.0/cli-troubleshooting-cheat-sheet

---

## NSE 4 - FortiOS 8.0 Administrator (100 min, 50-60 questions, FortiOS 8.0.0)

### Domain 1 — Deployment and system configuration (25-35%)

**1.1 Initial configuration** (step N4-D1a)
- Factory defaults, basic setup: https://docs.fortinet.com/document/fortigate/8.0.3/administration-guide/954635/getting-started
- FortiGuard licenses: https://docs.fortinet.com/document/fortigate/8.0.3/administration-guide/42459/fortiguard · https://docs.fortinet.com/document/fortigate/8.0.3/administration-guide/206588/fortiguard-settings
- Administrative access: https://docs.fortinet.com/document/fortigate/8.0.3/administration-guide/294491/administrator-profiles · https://docs.fortinet.com/document/fortigate/8.0.3/administration-guide/574723/interface-settings · https://docs.fortinet.com/document/fortigate/8.0.3/administration-guide/14906/administrator-account-options
- DHCP server: https://docs.fortinet.com/document/fortigate/8.0.3/administration-guide/783526/dhcp-servers-and-relays
- Configuration backup and restore: https://docs.fortinet.com/document/fortigate/8.0.3/administration-guide/702257/configuration-backup-and-restore
- Firmware upgrades: https://docs.fortinet.com/document/fortigate/8.0.3/administration-guide/596131/upgrading-individual-devices · https://docs.fortinet.com/document/fortigate/8.0.3/administration-guide/849341/upgrading-all-devices
- FortiAI / GenAI on the CLI: https://docs.fortinet.com/document/fortigate/8.0.3/administration-guide/18007/fortiai-assistant-and-cli-code-lab
- Trial VM licensing (lab): https://docs.fortinet.com/document/fortigate/8.0.0/administration-guide/416169 · https://docs.fortinet.com/document/fortigate/7.4.6/administration-guide/441460 (permanent trial limits)

**1.2 Log settings and diagnostics** (step N4-D1b)
- Log workflow and storage: https://docs.fortinet.com/document/fortigate/8.0.3/administration-guide/738890/log-and-report · https://docs.fortinet.com/document/fortigate/8.0.3/administration-guide/250999/log-settings-and-targets
- FortiAnalyzer device registration: https://docs.fortinet.com/document/fortigate/8.0.3/administration-guide/387082/log-devices · https://docs.fortinet.com/document/fortigate/8.0.3/administration-guide/575376/logging-to-fortigate-cloud-and-fortianalyzer-cloud
- Syslog: https://docs.fortinet.com/document/fortigate/8.0.3/administration-guide/818736/logging-to-syslog-servers
- Viewing and searching logs: https://docs.fortinet.com/document/fortigate/8.0.3/administration-guide/203836/viewing-logs · https://docs.fortinet.com/document/fortigate/8.0.3/administration-guide/904393/log-fields-and-log-content · https://docs.fortinet.com/document/fortigate/8.0.3/administration-guide/986892/sample-logs-by-log-type
- Logging specific events and traffic: https://docs.fortinet.com/document/fortigate/8.0.3/administration-guide/214026/logging-specific-events-and-traffic
- Session helper statistics: https://docs.fortinet.com/document/fortigate/8.0.0/new-features/314156/session-helper-statistics
- Telemetry hooks: GAP

**1.3 FGCP high availability** (step N4-D1c)
- FGCP overview: https://docs.fortinet.com/document/fortigate/8.0.0/administration-guide/62403 · https://docs.fortinet.com/document/fortigate/8.0.3/administration-guide/666376/high-availability
- Heartbeat: https://docs.fortinet.com/document/fortigate/8.0.3/administration-guide/843305/ha-heartbeat
- Session synchronization: https://docs.fortinet.com/document/fortigate/8.0.3/administration-guide/601315/session-synchronization-and-failover
- HA management interface: https://docs.fortinet.com/document/fortigate/8.0.0/administration-guide/119030 (cluster management access; reserved management interfaces)
- Cluster operation in the 8.0 GUI: https://docs.fortinet.com/document/fortigate/8.0.0/new-features/552036/gui-support-for-ha-actions-health-status-and-config-diff
- Cluster firmware upgrades: https://docs.fortinet.com/document/fortigate/8.0.0/administration-guide/758432 · https://docs.fortinet.com/document/fortigate/8.0.0/administration-guide/247944

**1.4 Resource and connectivity diagnostics** (step N4-D1c)
- Diagnostics overview: https://docs.fortinet.com/document/fortigate/8.0.3/administration-guide/816062/diagnostics · https://docs.fortinet.com/document/fortigate/8.0.3/administration-guide/451737/troubleshooting
- Debug flow: https://docs.fortinet.com/document/fortigate/8.0.0/administration-guide/54688 (Debugging the packet flow)
- Sniffer: https://docs.fortinet.com/document/fortigate/7.4.6/administration-guide/680228 (switch to 8.0)
- Session table: https://docs.fortinet.com/document/fortigate/7.4.9/administration-guide/562859 (switch to 8.0) · KB: https://community.fortinet.com/fortigate-3/troubleshooting-tip-fortigate-session-table-information-98621
- High CPU and memory: KB: https://community.fortinet.com/fortigate-3/troubleshooting-tip-basic-troubleshooting-for-high-memory-or-high-cpu-usage-94139
- Conserve mode: https://docs.fortinet.com/document/fortigate/8.0.3/administration-guide/194558/conserve-mode · KB: https://community.fortinet.com/fortigate-3/technical-tip-how-conserve-mode-is-triggered-99971 · https://community.fortinet.com/fortigate-3/troubleshooting-tip-how-to-do-initial-troubleshooting-of-high-memory-utilization-issues-conserve-mode-96838

**1.5 FortiGate VM and cloud** (step N4-D1d)
- FortiGate Public Cloud docs (AWS, Azure): https://docs.fortinet.com/product/fortigate-public-cloud
- FortiGate CNF: https://docs.fortinet.com/document/fortigate-cnf/latest/administration-guide
- Automation-ready configs (AWS VPN wizard, FortiManager Cloud auto-registration): https://docs.fortinet.com/document/fortigate/8.0.0/new-features/172807/new-cloud-sdn-orchestration-vpn-wizard-for-aws · https://docs.fortinet.com/document/fortigate/8.0.0/new-features/057264/auto-registration-of-fortigate-vms-to-fortimanager-cloud
- Public cloud threats, telemetry address: GAP. Use the official course.

**1.6 FortiSASE** (step N4-D1d)
- SASE concepts and components: https://docs.fortinet.com/document/fortisase/7.4.0/concept-guide
- Architecture and use cases (SIA, SPA, SSA): https://docs.fortinet.com/document/fortisase/latest/architecture-guide/520918/design-examples · https://docs.fortinet.com/document/fortisase/latest/secure-private-access-architecture-guide
- ZTNA integration: https://docs.fortinet.com/document/fortigate/8.0.0/new-features/795462/ztna-configuration-simplification · https://docs.fortinet.com/document/fortigate/8.0.0/new-features/589191/ztna-service-connector
- Identity and tagging: https://docs.fortinet.com/document/fortigate/8.0.0/new-features/432096/send-security-posture-tags-from-forticlient-to-fortios-directly-as-jwt · https://docs.fortinet.com/document/fortigate/8.0.0/new-features/586133/support-tags-in-dual-stack-ipv4-ipv6-ztna-policies
- DLP for GenAI chatbots, FortiData labels, OCR: see 3.2 and 3.4

### Domain 2 — Firewall policies and authentication (20-25%)

**2.1 Firewall policies** (step N4-D2a)
- Policies and objects: https://docs.fortinet.com/document/fortigate/8.0.3/administration-guide/728881/policy-and-objects
- Inspection modes: https://docs.fortinet.com/document/fortigate/7.6.6/administration-guide/922096 (feature comparison; switch to 8.0)
- Policy traffic logs: https://docs.fortinet.com/document/fortigate/8.0.3/administration-guide/214026/logging-specific-events-and-traffic
- Address and policy tags, dynamic tag groups: https://docs.fortinet.com/document/fortigate/8.0.3/administration-guide/54579/custom-tags · https://docs.fortinet.com/document/fortigate/8.0.0/new-features/054579/custom-tags-for-addresses-policies-and-dynamic-tag-address-groups

**2.2 SNAT and DNAT** (step N4-D2a)
- Central SNAT: https://docs.fortinet.com/document/fortigate/8.0.0/administration-guide/421028
- IP pools (dynamic SNAT): https://docs.fortinet.com/document/fortigate/7.6.4/administration-guide/29961 (switch to 8.0)
- DNAT with VIPs: https://docs.fortinet.com/document/fortigate/8.0.3/administration-guide/728694/destination-nat · https://docs.fortinet.com/document/fortigate/7.2.10/administration-guide/510402 (static VIPs; switch to 8.0) · https://docs.fortinet.com/document/fortigate/7.6.1/administration-guide/448790 (central DNAT)

**2.3 Authentication methods** (step N4-D2b)
- LDAP: https://docs.fortinet.com/document/fortigate/8.0.3/administration-guide/401976/ldap-servers
- RADIUS: https://docs.fortinet.com/document/fortigate/8.0.3/administration-guide/748748/radius-servers
- Monitoring users in the GUI: https://docs.fortinet.com/document/fortigate/8.0.3/administration-guide/879357/firewall-users-monitor
- Active vs passive authentication: covered across the LDAP, RADIUS and FSSO pages

**2.4 FSSO** (step N4-D2b)
- FSSO (DC agent mode, collector agent): https://docs.fortinet.com/document/fortigate/8.0.3/administration-guide/450337/fsso
- FSSO vs ZTNA identity: https://docs.fortinet.com/document/fortigate/8.0.3/administration-guide/450337/fsso together with the 1.6 ZTNA pages
- FortiIdentity Cloud SSO: https://docs.fortinet.com/document/fortigate/8.0.0/new-features/583245/sso-integration-with-fortiidentity-cloud

### Domain 3 — Content inspection (25-30%)

**3.1 Encrypted traffic** (step N4-D3a)
- Full SSL/SSH inspection, certificate inspection, private CA on endpoints: https://docs.fortinet.com/document/fortigate/8.0.3/administration-guide/929997/ssl-ssh-inspection
- TLS 1.3 hybrid post-quantum key exchange in inspection: https://docs.fortinet.com/document/fortigate/8.0.0/new-features/771310/support-for-hybrid-pqc-ssl-deep-inspection-in-proxy-mode

**3.2 Inspection modes and web filtering** (steps N4-D3a, N4-D3b)
- Flow vs proxy: https://docs.fortinet.com/document/fortigate/7.6.6/administration-guide/922096 (switch to 8.0)
- Web filter profiles, FortiGuard categories, URL filters: https://docs.fortinet.com/document/fortigate/8.0.3/administration-guide/833698/web-filter
- DLP blocking GenAI chatbots: https://docs.fortinet.com/document/fortigate/7.6.5/administration-guide/587193 (AI protection) · https://docs.fortinet.com/document/fortigate/7.6.4/administration-guide/116184 (block LLM apps by keyword) · https://docs.fortinet.com/document/fortigate/8.0.3/administration-guide/153498/data-loss-prevention

**3.3 Application control** (step N4-D3b)
- Profiles and matching: https://docs.fortinet.com/document/fortigate/8.0.3/administration-guide/302748/application-control
- GenAI application control: https://docs.fortinet.com/document/fortigate/8.0.0/new-features/679448/application-control-support-for-generative-ai

**3.4 Antivirus** (step N4-D3c)
- Flow and proxy AV profiles, protocol options: https://docs.fortinet.com/document/fortigate/8.0.3/administration-guide/836396/antivirus
- FortiData labels: https://docs.fortinet.com/document/fortigate/8.0.0/administration-guide/623853 (FortiData labels)

**3.5 IPS** (step N4-D3c)
- Sensors: https://docs.fortinet.com/document/fortigate/8.0.3/administration-guide/565562/intrusion-prevention
- IPS high CPU: KB: https://community.fortinet.com/fortigate-3/troubleshooting-tip-basic-troubleshooting-for-high-memory-or-high-cpu-usage-94139
- AI/ML for DNS tunneling detection: https://docs.fortinet.com/document/fortigate/8.0.0/new-features/542945/enhanced-dns-security-with-ai-and-ml-driven-threat-detection
- Extended SaaS database: https://docs.fortinet.com/document/fortigate/8.0.0/new-features/149282/expanded-casb-saas-application-database
- Known exploits: https://docs.fortinet.com/document/fortigate/8.0.0/new-features/038453/display-known-exploited-vulnerabilities-from-forticlient

### Domain 4 — Routing (10-15%)

**4.1 Static routing** (step N4-D4)
- Routing table, redundancy and load balancing: https://docs.fortinet.com/document/fortigate/8.0.3/administration-guide/804259/static-routing

**4.2 SD-WAN** (step N4-D4)
- Concepts, setup, routing behavior: https://docs.fortinet.com/document/fortigate/8.0.3/administration-guide/19246/sd-wan · https://docs.fortinet.com/document/fortigate/8.0.0/administration-guide/626338 (SD-WAN routing)
- Link usage and quality status: https://docs.fortinet.com/document/fortigate/8.0.0/administration-guide/580649 (link health monitor)
- Underlay bandwidth-based SD-WAN: https://docs.fortinet.com/document/fortigate/8.0.0/new-features/102595/sd-wan-underlay-bandwidth-steers-traffic · https://docs.fortinet.com/document/fortigate/7.6.9/administration-guide/884730/sd-wan-underlay-bandwidth-and-quality-monitoring-service

### Domain 5 — VPNs (10-15%)

**5.1 IPsec** (step N4-D5)
- Concepts: https://docs.fortinet.com/document/fortigate/8.0.3/administration-guide/520377/ipsec-vpn
- IPsec wizard, site-to-site: https://docs.fortinet.com/document/fortigate/8.0.3/administration-guide/202791/site-to-site-vpn · https://docs.fortinet.com/document/fortigate/8.0.0/new-features/233533/native-vpn-remote-access-support-in-vpn-wizard
- Redundant VPN between two FortiGates: https://docs.fortinet.com/document/fortigate/8.0.3/administration-guide/779201/aggregate-and-redundant-vpn
- TLS 1.3-based negotiation: https://docs.fortinet.com/document/fortigate/8.0.0/new-features/428828/tls-1-3-based-vpn-over-tcp
- Quantum-safe IPsec: https://docs.fortinet.com/document/fortigate/8.0.3/administration-guide/482471/post-quantum-readiness · https://docs.fortinet.com/document/fortigate/8.0.0/new-features/316673/signature-authentication-for-vpns-using-post-quantum-cryptography
- IKE proposal changes in 8.0: KB: https://community.fortinet.com/fortigate-3/technical-tip-ike-proposal-visibility-settings-in-fortios-8-0-and-sm4-sm3-algorithm-support-227846
- "IPsec v2" as the exam names it: GAP. Confirm in the official course what it refers to.

---

## NSE 5 - SD-WAN 7.6 Core Administrator (60-70 min, 30-35 questions, FortiOS 7.6, FortiManager 7.6)

Concept and design references for the whole exam:

- SD-WAN / SD-Branch Concept Guide: https://docs.fortinet.com/document/fortigate/7.6.0/sd-wan-sd-branch-concept-guide
- SD-WAN Architecture for Enterprise: https://docs.fortinet.com/document/fortigate/7.6.0/sd-wan-architecture-for-enterprise

### Domain 1 — SD-WAN architecture and concepts (15-25%)

**1.1 Basic enterprise architectures and DIA** (step S1a)
- SD-WAN overview: https://docs.fortinet.com/document/fortigate/7.6.9/administration-guide/19246/sd-wan
- Quick start, setup wizard, DIA: https://docs.fortinet.com/document/fortigate/7.6.9/administration-guide/889544/sd-wan-quick-start · https://docs.fortinet.com/document/fortigate/7.6.9/administration-guide/823480/results
- CLI setup: https://docs.fortinet.com/document/fortigate/7.6.9/administration-guide/256518/configuring-sd-wan-in-the-cli
- Widgets, traffic logs and events: https://docs.fortinet.com/document/fortigate/7.6.9/administration-guide/943037/monitoring-performance-sla · https://docs.fortinet.com/document/fortigate/7.6.9/administration-guide/856781/understanding-sd-wan-related-logs

**1.2 Members and zones** (step S1a)
- https://docs.fortinet.com/document/fortigate/7.6.9/administration-guide/942095/sd-wan-members-and-zones
- Zones in static routes and rules: https://docs.fortinet.com/document/fortigate/7.6.0/administration-guide/270527

**1.3 Health checks** (step S1b)
- Performance SLA overview and SLA targets: https://docs.fortinet.com/document/fortigate/7.6.9/administration-guide/867342/performance-sla-overview
- Active monitoring: https://docs.fortinet.com/document/fortigate/7.6.9/administration-guide/580649/link-health-monitor
- Passive monitoring: https://docs.fortinet.com/document/fortigate/7.6.9/administration-guide/208103/passive-wan-health-measurement · https://docs.fortinet.com/document/fortigate/7.6.9/administration-guide/379794/passive-health-check-measurement-by-internet-service-and-application
- Member state change actions, timers: https://docs.fortinet.com/document/fortigate/7.6.9/administration-guide/886953/sd-wan-transition-timers
- ICMP probes that carry SLA information: https://docs.fortinet.com/document/fortigate/7.6.5/administration-guide/848259 · https://docs.fortinet.com/document/fortigate/7.6.2/administration-guide/640630
- Advanced SLA settings: https://docs.fortinet.com/document/fortigate/7.6.9/administration-guide/584396/sd-wan-performance-sla (section index)

### Domain 2 — Traffic control, rules and routing (35-45%)

**2.1 SD-WAN rules** (step S2)
- Rules, rule lookup: https://docs.fortinet.com/document/fortigate/7.6.9/administration-guide/716691/sd-wan-rules
- Implicit rule: https://docs.fortinet.com/document/fortigate/7.6.9/administration-guide/216765/implicit-rule
- Strategies (manual, best quality, lowest cost SLA), quality metrics: https://docs.fortinet.com/document/fortigate/7.6.9/administration-guide/909895/strategy
- Internet services and applications as destinations: https://docs.fortinet.com/document/fortigate/7.6.9/administration-guide/745493/internet-service-and-application-control-steering · https://docs.fortinet.com/document/fortigate/7.6.9/administration-guide/125874/application-steering-using-sd-wan-rules
- Load balancing: https://docs.fortinet.com/document/fortigate/7.6.9/administration-guide/87794/use-sd-wan-rules-for-wan-link-selection-with-load-balancing
- Healthy-member preference: https://docs.fortinet.com/document/fortigate/7.6.9/administration-guide/416540/ensuring-sd-wan-prioritizes-healthy-sd-wan-members
- Local-out traffic: https://docs.fortinet.com/document/fortigate/7.6.9/administration-guide/848980/local-out-traffic
- Priority advantage, SLA target maps, `minimum-sla-meet-members`: GAP for dedicated pages. Look them up under `config system sdwan` in the 7.6 CLI Reference.

**2.2 SD-WAN routing** (step S2)
- Routing principles: https://docs.fortinet.com/document/fortigate/7.6.9/administration-guide/585479/routing-overview
- Member and zone static routes: https://docs.fortinet.com/document/fortigate/7.6.0/administration-guide/270527
- Policy routes and route lookup: https://docs.fortinet.com/document/fortigate/7.6.9/administration-guide/716691/sd-wan-rules (rule lookup section) · https://docs.fortinet.com/document/fortigate/7.6.9/administration-guide/804259/static-routing
- Member probe routes: GAP

**2.3 Performance controls and sessions** (step S2)
- Session table, protocol states, flags: https://docs.fortinet.com/document/fortigate/7.4.9/administration-guide/562859 (switch to 7.6) · KB: https://community.fortinet.com/fortigate-3/troubleshooting-tip-fortigate-session-table-information-98621
- Tracking SD-WAN sessions: https://docs.fortinet.com/document/fortigate/7.6.9/administration-guide/927885/tracking-sd-wan-sessions
- Session reevaluation and triggers: KB: https://community.fortinet.com/fortigate-3/technical-tip-routing-change-and-session-fail-over-with-sd-wan-99537 · https://community.fortinet.com/fortigate-3/technical-tip-interface-stickiness-for-sd-wan-142442
- Routing changes in SNAT sessions: KB: https://community.fortinet.com/fortigate-3/troubleshooting-tip-routing-changes-and-snat-snat-route-change-95931

### Domain 3 — Centralized management, visibility and troubleshooting (35-45%)

**3.1 Centralized management** (step S4)
- FortiManager 7.6 SD-WAN templates and metadata variables: https://docs.fortinet.com/document/fortimanager/7.6.1/administration-guide/526348
- SD-WAN Manager in FortiManager 7.6: https://docs.fortinet.com/document/fortimanager/7.6.0/new-features/784492 · https://docs.fortinet.com/document/fortimanager/7.6.5/administration-guide/339396
- Metadata variables in practice: KB: https://community.fortinet.com/fortimanager-27/technical-tip-metadata-variable-for-sd-wan-templates-140318
- Jinja in CLI templates: https://docs.fortinet.com/document/fortimanager/7.6.0/jinja-filters-and-functions

**3.2 Traffic and security logs** (step S3)
- https://docs.fortinet.com/document/fortigate/7.6.9/administration-guide/856781/understanding-sd-wan-related-logs · https://docs.fortinet.com/document/fortigate/7.6.9/administration-guide/943037/monitoring-performance-sla

**3.3 Troubleshooting** (step S3)
- Workflow: https://docs.fortinet.com/document/fortigate/7.6.9/administration-guide/357342/troubleshooting-workflow
- Command map: https://docs.fortinet.com/document/fortigate/7.6.9/administration-guide/731820/command-map
- Common failure patterns: https://docs.fortinet.com/document/fortigate/7.6.9/administration-guide/712671/common-failure-patterns
- Diagnose commands and examples: https://docs.fortinet.com/document/fortigate/7.6.9/administration-guide/406610/sd-wan-related-diagnose-commands · https://docs.fortinet.com/document/fortigate/7.6.9/administration-guide/818746/sd-wan-related-diagnose-command-examples
