---
topic: fortinet-sdwan-nse4-nse5
milestone: Week 1 — Initial configuration (N4-D1a), NSE 4 objective 1.1 on FortiOS 8.0. Done when a factory-reset VM reaches a working LAN with DHCP and safe admin access in under 20 minutes, CLI only.
---

## Sources

- title: Official exam page — NSE 4 FortiOS Administrator (FortiOS 8.0 tab)
  kind: primary-doc
  url: https://training.fortinet.com/local/staticpage/view.php?page=fortios_administrator_exam
  authority: Fortinet's own public exam page; it lists the format, domain weights and every sub-objective the exam tests.
  use: Read sub-objective 1.1 (initial configuration) on the FortiOS 8.0 tab and check this week's key concepts against it; objectives.md maps it to the doc pages below.
  ignore: The 7.6 tab and every domain past 1.1 this week.

- title: FortiOS 8.0 Administrator (self-paced course), module "System and Network Settings"
  kind: course
  url: https://training.fortinet.com/local/staticpage/view.php?page=library_fortios-administrator
  authority: Fortinet Training Institute's official course for the exam (FortiOS 8.0); its first module covers basic networking from factory defaults, administrator access, GUI and CLI use and device registration.
  use: Watch the System and Network Settings lessons first, then confirm every claim in the Administration Guide pages below and on the lab VM.
  ignore: Later modules (Logging onward) and the paid on-demand lab add-on; the KVM trial VM is enough this week.

- title: FortiOS 8.0 documentation (product landing page)
  kind: primary-doc
  url: https://docs.fortinet.com/product/fortigate/8.0
  authority: Fortinet's documentation library for the FortiOS version the NSE 4 exam tests; every Administration Guide and CLI Reference link below hangs off it.
  use: Entry point; make sure the version picker says 8.0.x (8.0.3 matches the lab VM) before you read any page.
  ignore: 7.x versions in the version picker and features outside objective 1.1.

- title: Getting started (FortiOS 8.0.3 Administration Guide)
  kind: primary-doc
  url: https://docs.fortinet.com/document/fortigate/8.0.3/administration-guide/954635/getting-started
  authority: Vendor Administration Guide section listing the setup path for a new FortiGate, mapped in objectives.md to objective 1.1.
  use: Orientation on factory defaults and the order of first-boot tasks (registration, admin password, interfaces, firmware); then do each task in the CLI.
  ignore: Its GUI walkthroughs and the migration/FortiConverter links.

- title: Using the CLI (FortiOS 8.0.3 Administration Guide)
  kind: primary-doc
  url: https://docs.fortinet.com/document/fortigate/8.0.3/administration-guide/498634/using-the-cli
  authority: Vendor guide section that defines FortiOS CLI usage; its child pages are Connecting to the CLI, CLI basics, Command syntax, Subcommands and Permissions.
  use: Start here and read Connecting to the CLI (console, SSH, GUI console, and the `show system interface port1` check) before the three pages below.
  ignore: The FortiExplorer Go connection method; you reach the VM through the virsh/serial console and SSH.

- title: CLI basics (FortiOS 8.0.3 Administration Guide)
  kind: primary-doc
  url: https://docs.fortinet.com/document/fortigate/8.0.3/administration-guide/896276/cli-basics
  authority: Vendor reference for CLI help (`?`), abbreviation (`g sy stat`), list editing, `grep` filtering (including `-f` for context) and paging.
  use: Learn `?`, Tab completion, abbreviations and `show | grep -f <word>`; practice each on the lab VM until you stop reaching for the GUI.
  ignore: Language and environment-variable sections.

- title: Command syntax (FortiOS 8.0.3 Administration Guide)
  kind: primary-doc
  url: https://docs.fortinet.com/document/fortigate/8.0.3/administration-guide/508024/command-syntax
  authority: Vendor definition of the CLI notation (`< >`, `{ }`, `[ ]`, `|`) that the CLI Reference uses on every page.
  use: Read once so CLI Reference entries such as `set allowaccess {option1}, {option2}` parse at a glance.
  ignore: Nothing; it is short.

- title: Subcommands (FortiOS 8.0.3 Administration Guide)
  kind: primary-doc
  url: https://docs.fortinet.com/document/fortigate/8.0.3/administration-guide/627485/subcommands
  authority: Vendor definition of table subcommands (edit, delete, purge, rename, get, show) and field subcommands (set, unset, select, unselect, append, clear, next, abort, end).
  use: Core page for the week: know exactly what `next` vs `end` vs `abort` saves, `get` (includes defaults) vs `show` (only non-defaults), `edit 0`, and `set` vs `append` vs `unselect` on list fields. This page does not name `show full-configuration`; compare it with `show` and `get` on the lab VM (for example on `system interface port3`).
  ignore: `purge` except to know it can't be undone.

- title: FortiOS 8.0 CLI Reference
  kind: primary-doc
  url: https://docs.fortinet.com/document/fortigate/8.0.0/cli-reference/84566/fortios-cli-reference
  authority: Vendor reference for every FortiOS 8.0 CLI command; it states it applies to all 8.0.x releases (the 8.0.3 link redirects here).
  use: Look up the exact fields of any command in this week's lab; the specific pages below cover the ones you'll use most.
  ignore: The thousand-odd commands outside `config system` and `execute` this week.

- title: config system interface (FortiOS 8.0 CLI Reference)
  kind: primary-doc
  url: https://docs.fortinet.com/document/fortigate/8.0.0/cli-reference/317104469/config-system-interface
  authority: Vendor field list for interface configuration, including `mode`, `ip`, `allowaccess`, `role` and VLAN fields.
  use: Configure port1-port3 from the console: addressing, `allowaccess` per interface (keep HTTP/Telnet off the WAN), and a VLAN sub-interface if time allows.
  ignore: Wi-Fi, LTE, DSL, switch-controller and aggregate fields; they don't exist on a 3-port KVM VM.

- title: config system admin (FortiOS 8.0 CLI Reference)
  kind: primary-doc
  url: https://docs.fortinet.com/document/fortigate/8.0.0/cli-reference/390485493/config-system-admin
  authority: Vendor field list for administrator accounts, including `accprofile`, `trusthost1`-`trusthost10` and `disallowed-login-methods`.
  use: Create a second admin with a restricted profile and trusted hosts limited to the LAN subnet; then prove a login from outside them fails.
  ignore: Remote-auth, FortiToken and SSO fields (week 4 material).

- title: config system dhcp server (FortiOS 8.0 CLI Reference)
  kind: primary-doc
  url: https://docs.fortinet.com/document/fortigate/8.0.0/cli-reference/121865377/config-system-dhcp-server
  authority: Vendor field list for the FortiGate DHCP server (`interface`, `ip-range`, `default-gateway`, `netmask`, `dns-service`, reservations).
  use: Build the LAN DHCP server on port3 and confirm the podman LAN client gets a lease.
  ignore: DDNS, relay and option-82 fields.

- title: execute backup (FortiOS 8.0 CLI Reference)
  kind: primary-doc
  url: https://docs.fortinet.com/document/fortigate/8.0.0/cli-reference/229031989/execute-backup
  authority: Vendor syntax for every `execute backup config` target (flash, ftp, scp, sftp, tftp, usb, management-station).
  use: Back up to your host over SCP or TFTP, once plain and once with a password; restore with the matching `execute restore config` command.
  ignore: `execute backup disk` log and IPS variants.

- title: execute factoryreset (FortiOS 8.0 CLI Reference)
  kind: primary-doc
  url: https://docs.fortinet.com/document/fortigate/8.0.0/cli-reference/696291757/execute-factoryreset
  authority: Vendor syntax for the factory reset, including the `keepvmlicense` parameter.
  use: Reset before each timed mastery-check attempt with `execute factoryreset keepvmlicense`, so the trial license survives the reset.
  ignore: `factoryreset2` and other reset variants.

- title: FortiGuard (FortiOS 8.0.3 Administration Guide)
  kind: primary-doc
  url: https://docs.fortinet.com/document/fortigate/8.0.3/administration-guide/42459/fortiguard
  authority: Vendor description of FortiGuard services, the FortiGuard Distribution Network and the Subscriptions and FortiGuard settings tabs.
  use: Learn which subscription unlocks which feature and how license validation reaches FDN; read the linked FortiGuard settings page for update schedules. Compare with what the trial VM's `get system status` shows.
  ignore: Anycast and air-gap licensing detail.

- title: Permanent trial mode for FortiGate-VM (FortiOS 8.0.3 Administration Guide)
  kind: primary-doc
  url: https://docs.fortinet.com/document/fortigate/8.0.3/administration-guide/441460/permanent-trial-mode-for-fortigate-vm
  authority: Fortinet's own 8.0.3 statement of the evaluation license limits (one per FortiCloud account, 1 CPU/2 GB, three interfaces, policies and routes, no FortiCare, no FortiGuard, two VDOMs) and the CLI activation steps.
  use: Know what the lab VM can't do so you don't mistake a trial limit for a config error; know `execute vm-license-options` and `execute vm-license`.
  ignore: Paid VM licensing pages.

- title: VM license (FortiOS 8.0.3 Administration Guide)
  kind: primary-doc
  url: https://docs.fortinet.com/document/fortigate/8.0.3/administration-guide/416169/vm-license
  authority: Vendor definition of each VM license status (Valid, Validation overdue, Grace Period, Duplicate copy, Invalid) and what each does to traffic.
  use: Read the `License Status` line in `get system status` correctly.
  ignore: FortiManager-based license validation.

- title: Administrator profiles (FortiOS 8.0.3 Administration Guide)
  kind: primary-doc
  url: https://docs.fortinet.com/document/fortigate/8.0.3/administration-guide/294491/administrator-profiles
  authority: Vendor reference for access profiles (`config system accprofile`): super_admin vs custom profiles, read/write per area, and access to FortiAI.
  use: Build a read-only profile and assign it; check which CLI commands the restricted admin loses.
  ignore: VDOM-scoped profile detail (single-VDOM lab).

- title: Administrator account options (FortiOS 8.0.3 Administration Guide)
  kind: primary-doc
  url: https://docs.fortinet.com/document/fortigate/8.0.3/administration-guide/14906/administrator-account-options
  authority: Vendor page that defines restricting logins to trusted hosts and how trusted hosts interact with SSO admins.
  use: Learn the trusted-host rule (a login from outside every trusted host is refused) and apply it in the lab.
  ignore: FortiToken, FortiAuthenticator and guest-provisioning options.

- title: Interface settings (FortiOS 8.0.3 Administration Guide)
  kind: primary-doc
  url: https://docs.fortinet.com/document/fortigate/8.0.3/administration-guide/574723/interface-settings
  authority: Vendor reference for per-interface settings, including IPv4/IPv6 Administrative Access, the DHCP server toggle and the `set allowaccess` CLI syntax.
  use: Map each field to its CLI equivalent; use the Interfaces section of the guide for VLAN and zone concepts.
  ignore: Hardware-switch, LAG and FortiSwitch interface types.

- title: DHCP servers and relays (FortiOS 8.0.3 Administration Guide)
  kind: primary-doc
  url: https://docs.fortinet.com/document/fortigate/8.0.3/administration-guide/783526/dhcp-servers-and-relays
  authority: Vendor explanation of server vs relay mode, address ranges (up to ten) and the default DHCP server on entry-level models.
  use: Concept page behind `config system dhcp server`; know server vs relay for the exam.
  ignore: The entry-level default (192.168.1.110-210); the KVM VM doesn't ship with it.

- title: Configuration backup and restore (FortiOS 8.0.3 Administration Guide)
  kind: primary-doc
  url: https://docs.fortinet.com/document/fortigate/8.0.3/administration-guide/702257/configuration-backup-and-restore
  authority: Vendor definition of the three protection methods (Encrypted, Secrypt, Obfuscated), FortiOS vs YAML format, CLI backup and restore, revisions and factory-default restore.
  use: Know which formats can be restored (obfuscated can't) and what a password protects; follow its CLI section in the lab.
  ignore: USB and multi-VDOM backup variants.

- title: About firmware installations (FortiOS 8.0.3 Administration Guide)
  kind: primary-doc
  url: https://docs.fortinet.com/document/fortigate/8.0.3/administration-guide/991485/about-firmware-installations
  authority: Vendor statement that minor and major upgrades need a valid Firmware & General Updates (FMWR) license, and that you should back up before any firmware change.
  use: Understand why the trial VM can't upgrade across versions and why upgrades follow a path; then read Upgrading individual devices.
  ignore: FIPS firmware and the RSS feed.

- title: Upgrading individual devices (FortiOS 8.0.3 Administration Guide)
  kind: primary-doc
  url: https://docs.fortinet.com/document/fortigate/8.0.3/administration-guide/596131/upgrading-individual-devices
  authority: Vendor procedure for the FortiGate upgrade wizard (upgrade type, firmware, schedule, review) and its recommended-firmware logic.
  use: Know the steps and that the wizard follows the upgrade path; you can't run it on the trial VM.
  ignore: FortiAP, FortiExtender and FortiSwitch upgrade steps.

- title: FortiGate Upgrade Path Tool
  kind: tool
  url: https://docs.fortinet.com/upgrade-tool/fortigate
  authority: Fortinet's own tool that lists the supported intermediate versions between two FortiOS builds for a given model.
  use: Generate one path (for example 7.4.x to 8.0.3 for a FortiGate-VM64) so "upgrade path" means a concrete list to you.
  ignore: Model-specific notes for hardware you don't have.

- title: FortiAI assistant and CLI Code Lab (FortiOS 8.0.3 Administration Guide)
  kind: primary-doc
  url: https://docs.fortinet.com/document/fortigate/8.0.3/administration-guide/18007/fortiai-assistant-and-cli-code-lab
  authority: Vendor description of FortiAI-Assist in FortiOS 8.0: RAG documentation help, diagnostic analysis and CLI script execution, provider choice (FortiAI or OpenAI), tokens, and admin-profile control.
  use: Know what it does, what it needs (subscription or OpenAI key) and that administrator profiles gate it; the trial VM has no FortiGuard, so expect it to be unavailable in the lab.
  ignore: The FortiAI examples page and token-purchase detail.

## Ignore

- The objectives.md 1.1 link "Management access" (119030): in 8.0.3 it covers HA-cluster management interfaces, not per-interface admin access or trusted hosts. Use Interface settings and Administrator account options above; HA management is week 9.
- "Upgrading all devices" (849341): Security Fabric-wide upgrades of FortiAPs and FortiSwitches; no exam value this week and nothing to try on a single VM.
- FortiOS 6.x/7.x guides, Fortinet Community threads and third-party blogs with old CLI output: defaults, field names and the `get system status` license lines changed across versions. If a page doesn't say 8.0, confirm against the 8.0.3 pages above or the lab VM.
- Hardware-model specifics (default `internal`/`lan` switch, the 192.168.1.99 address and default DHCP scope on entry-level boxes, the BIOS registration requirement, hardware switches, PoE, Wi-Fi): the KVM VM has port1-port3 and none of these defaults.
- GUI-only walkthroughs, including the Summary of steps page and GUI screenshots in the course: the mastery check is CLI only, so learn the GUI field only to map it to its `set` line.
- Braindump and "actual exam questions" sites: they break the candidate agreement, can void the certification and teach memorized answers.
- Later-week material (firewall policies and NAT, logging, SD-WAN 7.6, FortiManager, FortiSASE, HA): objectives.md maps every objective; the Librarian curates each when its week comes.
