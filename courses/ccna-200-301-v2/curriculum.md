---
topic: ccna-200-301-v2
destination: Pass Cisco CCNA 200-301 v2.0 in the September 6-17, 2027 window, having passed the mastery check for every one of the blueprint's 29 topics in a hands-on lab.
baseline: Former network engineer (4 years, CCNA ~2016, Juniper JNCIS-SEC), then 6 years sales engineering, now a software engineer; strong on scripting/Linux/DNS, rusty on IOS CLI, thin on IPv6, wireless, RPVST+ guards and L2 security.
time_budget: 8 hours/week
---

Paused 2026-12-07 to 2027-03-07 for the Fortinet NSE 4/NSE 5 course (`courses/fortinet-sdwan-nse4-nse5`); all milestones moved 13 weeks later.

Blueprint: [Implementing and Administering Cisco Solutions (CCNA) v2.0](https://learningcontent.cisco.com/documents/marketing/exam-topics/200-301_CCNA_v2.0_Exam_Topics_PDF.pdf). v2.0 first test date 2027-02-03; 120 minutes. Step IDs match Cisco's topic numbers.

Tiers: **refresh** = known before, re-drill · **learn** = new or thin since 2016 · **leverage** = software background gives a head start. Cisco's verb sets the depth: Describe/Explain = concepts; Interpret/Validate = read output; Configure/Use/Manage = build from memory; Troubleshoot/Diagnose = find faults from evidence.

Daily habits: 15 min spaced-repetition review (cards generated from each topic's key concepts); 5-10 min subnetting/IPv6 drill on weekdays; Every lab ends with a 'break it, then fix it' pass: introduce one fault, troubleshoot from show output only.

Domain weights: 1.0 Network Infrastructure and Connectivity 25% (41 h planned); 2.0 Switching and Network Access 25% (34 h planned); 3.0 IP Routing 20% (28 h planned); 4.0 Network Services and Security 20% (39 h planned); 5.0 AI, and Network Operations and Management 10% (19 h planned).

## Sequence

0. **Lab and tooling setup** (week 0). Build CML or containerlab with IOS XE/IOL images: 2 multilayer distribution switches, 2 access switches, 3 routers (one edge/NAT), 3 Linux hosts. Add an Ansible control node, TACACS+, FreeRADIUS, DNS (CoreDNS/BIND), rsyslog, an SNMP manager, an SCP/SFTP server and Wireshark. Keep configs in git; every lab starts from a tagged baseline. Packet Tracer is not enough for v2.0 (it can't be driven by Ansible, and some v2.0 features may be unsupported).

1. **1.3 Troubleshoot IPv4 addressing, assignment, and subnetting (public and private)** — Troubleshoot · refresh · 8 h · week 1 · domain 1.0
   - Key concepts:
     - [ ] RFC 1918 ranges, APIPA 169.254.0.0/16, loopback, special-use ranges
     - [ ] VLSM, summarization boundaries, /30 vs /31 point-to-point
     - [ ] Classic faults: wrong mask, wrong gateway, overlapping subnets, duplicate IP, gateway outside subnet
   - Commands: `show ip interface brief`; `show ip interface`; `show arp`; `ping / extended ping`
   - Labs:
     - [ ] Subnetting drills to speed: network, broadcast, host range and mask for any /8-/32
     - [ ] Fault tickets: misaddress hosts/router interfaces in a 3-VLAN lab, diagnose from show output only
   - Mastery check: 20 mixed subnetting problems in 20 minutes at 100% accuracy; resolve 5 addressing fault tickets without looking at configs.

2. **1.1 Diagnose copper and fiber interface and cable problems, such as collisions, errors, duplex and speed mismatches, distance limits, signal levels, pinouts, and cable types** — Diagnose · refresh · 6 h · week 1 · domain 1.0
   - Key concepts:
     - [ ] Duplex mismatch signature: late collisions on the half-duplex side, CRC/FCS and runts on the full-duplex side
     - [ ] Interface counters: input errors, CRC, runts, giants, output drops, collisions, late collisions
     - [ ] Copper: Cat5e/6/6a, 100 m channel limit, T568A/B pinouts, straight vs crossover, Auto-MDIX
     - [ ] Fiber: multimode vs single-mode, common SFP/SFP+ types (SR, LR), connector types (LC, SC), distance limits
     - [ ] Optical signal levels: Tx/Rx power in dBm via DOM, what 'too low' looks like
     - [ ] Interface states: up/up, up/down, administratively down, err-disabled
   - Commands: `show interfaces`; `show interfaces status`; `show interfaces counters errors`; `show interfaces transceiver [detail]`; `speed / duplex (interface)`
   - Labs:
     - [ ] Force speed/duplex mismatches between two switches; record which counters move (virtual images may not simulate physical-layer counters faithfully, so also study real output samples)
     - [ ] Build a reference table: cable/optic type -> max distance -> typical use
   - Mastery check: Given a 'show interfaces' output, identify the fault (duplex, cabling, optics, err-disable) and the fix in under 2 minutes.

3. **1.2 Explain the roles of hypervisors, virtual machines, and containers** — Explain · leverage · 2 h · week 2 · domain 1.0
   - Key concepts:
     - [ ] Type 1 (bare-metal) vs Type 2 (hosted) hypervisors
     - [ ] VM vs container: kernel sharing, isolation, footprint, startup time
     - [ ] Virtual switching: vSwitch, VM NICs, how VLAN tags reach VMs (ties to 2.2.d)
     - [ ] Network appliances as VMs/containers (virtual routers, firewalls)
   - Labs:
     - [ ] Inspect your CML/containerlab host: identify hypervisor type, the virtual bridges, and how a node's interface maps to the host
   - Mastery check: Explain, Cisco-style, when you would choose a VM vs a container for a network function and how its traffic reaches the physical network.

4. **5.3 Describe network management approaches (device-based, cloud-based, controller-based, automation-based, and infrastructure as code)** — Describe · leverage · 3 h · week 2 · domain 5.0
   - Key concepts:
     - [ ] Device-by-device CLI vs cloud-managed (e.g., Meraki) vs controller-based (e.g., Catalyst Center)
     - [ ] Automation-based (scripts, Ansible) and IaC (declarative, version-controlled, reviewed, idempotent)
     - [ ] Northbound vs southbound interfaces; tradeoffs of each approach
   - Labs:
     - [ ] Comparison table: who holds state, how changes are made, rollback, scale, skills needed
   - Mastery check: For a given organization profile, recommend a management approach and defend it.

5. **1.4 Troubleshoot IPv6 addressing, assignment, and prefix sizing (unicast and modified EUI-64)** — Troubleshoot · learn · 10 h · week 3-4 · domain 1.0
   - Key concepts:
     - [ ] Address types: global unicast, unique local (FC00::/7), link-local (FE80::/10), multicast (FF00::/8), anycast
     - [ ] Abbreviation rules (leading zeros, single ::)
     - [ ] Modified EUI-64: split MAC, insert FFFE, flip the 7th (U/L) bit
     - [ ] Prefix sizing: /48 site, /64 LAN (SLAAC requires /64), /127 point-to-point
     - [ ] Assignment: static, SLAAC, stateless DHCPv6, stateful DHCPv6; RA flags (M, O)
     - [ ] NDP: RS/RA/NS/NA, DAD, solicited-node multicast
   - Commands: `ipv6 unicast-routing`; `ipv6 address <prefix>/64 eui-64`; `ipv6 address autoconfig`; `show ipv6 interface [brief]`; `show ipv6 neighbors`
   - Labs:
     - [ ] Compute EUI-64 addresses by hand for 10 MACs, then verify on router interfaces
     - [ ] Dual-stack the 3-VLAN lab; break it (missing ipv6 unicast-routing, wrong prefix length, /64 vs non-/64 SLAAC) and fix
   - Mastery check: Compress/expand any IPv6 address, derive an EUI-64 address by hand, and explain why a host did or did not get a SLAAC address.

6. **1.6 Troubleshoot wired and wireless client connectivity (IP configuration, reachability, and wireless security settings) on Windows, macOS, and Linux** — Troubleshoot · leverage · 4 h · week 4 · domain 1.0
   - Key concepts:
     - [ ] Reading client IP config: address, mask/prefix, gateway, DNS, DHCP lease, APIPA as a DHCP-failure signal
     - [ ] Reachability ladder: loopback -> own IP -> gateway -> remote IP -> name
     - [ ] Wireless client faults: wrong SSID/security type, PSK mismatch, 802.1X credential/cert failure
   - Commands: Windows: ipconfig /all, ipconfig /release|/renew, netsh wlan show interfaces, tracert, nslookup; macOS: ifconfig, ipconfig getifaddr en0, networksetup -getinfo Wi-Fi, traceroute; Linux: ip addr, ip route, ip neigh, nmcli, resolvectl status, traceroute, dig
   - Labs:
     - [ ] Make a one-page per-OS command cheat sheet; practice on each OS you have access to (VM for any you don't)
   - Mastery check: For each OS, state the command that shows address/gateway/DNS and diagnose an APIPA or wrong-gateway client from its output.

7. **1.5 Describe wireless principles** — Describe · learn · 6 h · week 5 · domain 1.0
   - Subtopics: 1.5.a Band and channel selection; 1.5.b RF characteristics; 1.5.c Security protocols; 1.5.d Causes of interference
   - Key concepts:
     - [ ] Bands: 2.4 GHz (non-overlapping 1/6/11), 5 GHz, 6 GHz; channel width tradeoffs (20/40/80/160 MHz)
     - [ ] RF: dBm, mW, the 3 dB / 10 dB rules, RSSI, noise floor, SNR, attenuation, reflection, refraction, absorption, scattering
     - [ ] Security: WEP/WPA (legacy), WPA2 vs WPA3, Personal (PSK/SAE) vs Enterprise (802.1X/EAP + RADIUS)
     - [ ] Interference: co-channel, adjacent-channel, non-802.11 sources (microwave, Bluetooth, cordless phones), physical obstructions
   - Labs:
     - [ ] Use a Wi-Fi analyzer on your laptop/phone to survey your home: band, channel, width, RSSI, SNR of nearby SSIDs
   - Mastery check: Given a scenario (dense office, 2.4 GHz only, poor throughput), choose channels/band/security and justify with RF terms.

8. **1.7 Troubleshoot DHCPv4 client, server, and relay on IOS devices** — Troubleshoot · refresh · 5 h · week 6 · domain 1.0
   - Key concepts:
     - [ ] DORA exchange; broadcast vs unicast behavior; why a relay is needed across subnets
     - [ ] IOS DHCP server: pools, excluded addresses, default-router, dns-server, lease
     - [ ] Relay: ip helper-address on the client-facing interface (giaddr)
     - [ ] Faults: missing helper, pool exhausted, excluded range wrong, address conflicts, wrong default-router
   - Commands: `ip dhcp excluded-address`; `ip dhcp pool / network / default-router / dns-server`; `ip helper-address`; `ip address dhcp`; `show ip dhcp binding`; `show ip dhcp pool`; `show ip dhcp conflict`; `debug ip dhcp server packet`
   - Labs:
     - [ ] Router as DHCP server for two VLANs, one local and one via relay; introduce four faults and fix each
   - Mastery check: Restore DHCP for a broken remote VLAN using only show/debug output.

9. **2.1 Configure switch-to-switch and switch-to-router connectivity** — Configure · refresh · 10 h · week 7 · domain 2.0
   - Subtopics: 2.1.a Layer 2 and Layer 3 physical interfaces; 2.1.b Layer 2 802.1Q trunk interfaces; 2.1.c Layer 2 and Layer 3 LACP port-channel/EtherChannel; 2.1.d Switch virtual interfaces (SVIs)
   - Key concepts:
     - [ ] Routed ports (no switchport) vs switchports
     - [ ] 802.1Q: native VLAN, allowed VLAN list, DTP modes and why to disable negotiation
     - [ ] LACP active/passive; member consistency requirements (speed, duplex, mode, VLANs); suspended members
     - [ ] L3 port-channels; SVIs and the conditions for an SVI to be up/up; ip routing on multilayer switches
     - [ ] Router-on-a-stick subinterfaces vs SVIs
   - Commands: `switchport mode trunk`; `switchport trunk native vlan`; `switchport trunk allowed vlan`; `switchport nonegotiate`; `no switchport`; `channel-group <n> mode active`; `interface vlan <id>`; `ip routing`; `show interfaces trunk`; `show etherchannel summary`; `show lacp neighbor`; `show ip interface brief`
   - Labs:
     - [ ] Build a collapsed core: two multilayer switches joined by an L2 LACP trunk, an L3 LACP uplink to a router, SVIs for 3 VLANs; break native VLAN, allowed list and LACP mode, then fix
   - Mastery check: Build the topology from a blank config in under 30 minutes and verify every link with show commands.

10. **2.2 Configure Layer 2 switch port attributes for edge hosts (VLAN, PoE, port channel, and LACP)** — Configure · learn · 6 h · week 8 · domain 2.0
   - Subtopics: 2.2.a Desktops, printers, and IoT appliances; 2.2.b Wireless access points (standalone and controller-based); 2.2.c VoIP phones; 2.2.d Virtualized hosts; 2.2.e Network appliances
   - Key concepts:
     - [ ] Access ports for end hosts; PoE classes and power budget
     - [ ] AP port modes: controller-based local-mode APs typically on an access port (CAPWAP), FlexConnect/standalone APs typically on a trunk
     - [ ] Voice VLAN: data on access VLAN, voice tagged; CDP/LLDP-MED role
     - [ ] Hypervisor hosts: trunks carrying multiple VM VLANs, LACP bundles to servers
     - [ ] Appliances (firewalls, load balancers): trunk vs access, port-channel uplinks
   - Commands: `switchport mode access`; `switchport access vlan`; `switchport voice vlan`; `power inline auto|never`; `show power inline`; `spanning-tree portfast [trunk]`
   - Labs:
     - [ ] Write and apply an edge-port template for each of the five host types; document why each choice
   - Mastery check: Given a host type, produce the correct port config from memory and explain the VLAN/tagging behavior.

11. **2.3 Validate network documentation using CDP and LLDP** — Validate · refresh · 2 h · week 8 · domain 2.0
   - Key concepts:
     - [ ] CDP (Cisco, on by default) vs LLDP (standard, off by default on IOS)
     - [ ] Fields: device ID, local/remote port, platform, capabilities, management address
     - [ ] Security tradeoff of discovery protocols on edge ports
   - Commands: `show cdp neighbors [detail]`; `lldp run`; `show lldp neighbors [detail]`; `no cdp enable (interface)`
   - Labs:
     - [ ] Given a diagram with two deliberate errors, use CDP/LLDP to find and correct them
   - Mastery check: Rebuild an unlabeled topology diagram from neighbor output alone.

12. **2.5 Configure Rapid PVST+ operations** — Configure · learn · 8 h · week 9 · domain 2.0
   - Subtopics: 2.5.a Root port, root bridge (primary/secondary), and other port roles; 2.5.b Port states and roles; 2.5.c PortFast; 2.5.d Root guard, loop guard, and BPDU guard
   - Key concepts:
     - [ ] Bridge ID (priority + extended system ID + MAC); root election; root port and designated port selection, tie-breakers
     - [ ] RSTP roles: root, designated, alternate, backup; states: discarding, learning, forwarding
     - [ ] Link types (point-to-point vs shared) and edge ports; proposal/agreement
     - [ ] PortFast semantics; BPDU guard -> err-disabled; root guard -> root-inconsistent; loop guard -> loop-inconsistent
   - Commands: `spanning-tree mode rapid-pvst`; `spanning-tree vlan <id> root primary|secondary`; `spanning-tree vlan <id> priority`; `spanning-tree portfast [default]`; `spanning-tree bpduguard enable`; `spanning-tree guard root|loop`; `show spanning-tree [vlan <id>]`; `show spanning-tree inconsistentports`; `errdisable recovery cause bpduguard`
   - Labs:
     - [ ] Triangle of three switches: predict roles on paper, then verify; move the root per VLAN; trigger each guard and recover
   - Mastery check: Predict every port role in a 3-4 switch topology before running show commands, with zero errors.

13. **2.4 Troubleshoot basic Layer 2 and Layer 3 connectivity and device operations using show commands (including show logs), ping, extended ping, traceroute, and packet capture output** — Troubleshoot · learn · 8 h · week 10 · domain 2.0
   - Key concepts:
     - [ ] Structured method: bottom-up / follow-the-path; isolate L1 -> L2 -> L3
     - [ ] Extended ping options: source interface, size, DF bit, repeat count; reading !, ., U, M
     - [ ] Traceroute output: * hops, loops, asymmetric paths
     - [ ] show logging buffer as evidence
     - [ ] Packet capture: reading Ethernet/IP/TCP/UDP/ICMP/ARP fields in Wireshark; IOS XE Embedded Packet Capture
   - Commands: `ping (extended)`; `traceroute`; `show logging`; `show mac address-table`; `show arp`; `show ip route`; `monitor capture <name> interface <if> both / match any / start / stop`; `show monitor capture <name> buffer brief`
   - Labs:
     - [ ] Capture and annotate: ARP resolution, ICMP echo, TCP 3-way handshake, DHCP DORA, OSPF hello
     - [ ] Run 10 mixed fault tickets across the switching lab, logging the evidence for each
   - Mastery check: Given a packet capture excerpt, explain what happened and where it failed; resolve an unknown fault in under 10 minutes.

14. **3.1 Interpret a routing table to identify the next hop for a packet (routing source, prefix/mask, administrative distance, metric, and default route)** — Interpret · refresh · 4 h · week 11 · domain 3.0
   - Key concepts:
     - [ ] Longest-prefix match first; then administrative distance between sources; then metric within a source
     - [ ] Default ADs: connected 0, static 1, eBGP 20, EIGRP 90, OSPF 110, RIP 120, iBGP 200
     - [ ] Route codes (C, L, S, O, O IA, S*), gateway of last resort
   - Commands: `show ip route`; `show ip route <address>`; `show ipv6 route`
   - Labs:
     - [ ] Write 20 'which next hop?' questions from your own lab routing tables and answer them
   - Mastery check: Pick the correct next hop for any destination from a routing table, explaining LPM vs AD vs metric.

15. **3.2 Troubleshoot IPv4 and IPv6 static routing** — Troubleshoot · refresh · 6 h · week 11 · domain 3.0
   - Subtopics: 3.2.a Default route; 3.2.b Network route; 3.2.c Host route; 3.2.d Floating static route
   - Key concepts:
     - [ ] Next-hop vs exit-interface vs fully specified static routes
     - [ ] IPv6 static with a link-local next hop requires the exit interface
     - [ ] Floating static: AD set above the dynamic protocol's AD
     - [ ] Faults: wrong next hop, missing return route, recursive lookup failure, floating route never installing
   - Commands: `ip route <net> <mask> <next-hop|interface> [AD]`; `ipv6 route <prefix> <interface> <link-local>`; `show ip route static`; `show ipv6 route static`
   - Labs:
     - [ ] Dual-stack three-router chain with default, network, host and floating routes; fail the primary link and watch the floating route install
   - Mastery check: Fix five broken static-route scenarios (IPv4 and IPv6) from show output alone.

16. **3.3 Configure single-area OSPFv2 (IPv4) and OSPFv3 (IPv6)** — Configure · learn · 14 h · week 12-13 · domain 3.0
   - Subtopics: 3.3.a Neighbor adjacencies (excluding authentication); 3.3.b Point-to-point networks; 3.3.c Broadcast networks (DR/BDR selection); 3.3.d Router ID
   - Key concepts:
     - [ ] Neighbor requirements: area, subnet/mask, hello/dead timers, MTU, network type, unique router ID, not passive
     - [ ] Neighbor states Down -> Full; stuck in ExStart/Exchange usually means MTU mismatch
     - [ ] Network types: broadcast (DR/BDR, priority, non-preemptive election) vs point-to-point
     - [ ] Router ID selection: manual -> highest loopback -> highest active interface
     - [ ] OSPFv3: enabled per interface, uses link-local addresses, still uses a 32-bit router ID
     - [ ] Cost and reference bandwidth; passive-interface; default-information originate
   - Commands: `router ospf <pid> / router-id / network <net> <wildcard> area 0`; `ip ospf <pid> area 0 (interface)`; `ip ospf network point-to-point`; `ip ospf priority`; `ipv6 router ospf <pid>`; `ipv6 ospf <pid> area 0`; `passive-interface`; `show ip ospf neighbor`; `show ip ospf interface [brief]`; `show ipv6 ospf neighbor`; `clear ip ospf process`
   - Labs:
     - [ ] Week 12: OSPFv2 on a 4-router mix of broadcast and p2p links; control DR/BDR with priority; set router IDs
     - [ ] Week 13: add OSPFv3 dual-stack; then 8 adjacency fault tickets (timers, area, MTU, passive, network-type, duplicate RID)
   - Mastery check: Bring up dual-stack single-area OSPF from blank configs in 20 minutes; name the cause of a failed adjacency from neighbor state and debug output.

17. **3.4 Interpret the operational status of first-hop redundancy protocols (HSRP and VRRP)** — Interpret · learn · 4 h · week 14 · domain 3.0
   - Key concepts:
     - [ ] Purpose: a virtual gateway IP/MAC shared by routers
     - [ ] HSRP: active/standby, default priority 100, preemption off by default, v1 vs v2, virtual MAC 0000.0c07.acXX (v1) / 0000.0c9f.fXXX (v2)
     - [ ] VRRP: master/backup, preemption on by default, virtual MAC 0000.5e00.01XX, can use a real interface IP as the virtual IP
     - [ ] Reading state: who forwards, what happens on failure, effect of preempt and tracking
   - Commands: `standby <grp> ip|priority|preempt`; `vrrp <grp> address-family ipv4 (IOS XE syntax varies)`; `show standby [brief]`; `show vrrp [brief]`
   - Labs:
     - [ ] Configure HSRP then VRRP on two gateways; read status output before and after failing the active router, with and without preempt
   - Mastery check: From 'show standby brief' / 'show vrrp brief', state which router forwards and what changes after a given failure.

18. **4.6 Configure IPv4 access control lists (standard, extended, numbered, and named)** — Configure · refresh · 8 h · week 15 · domain 4.0
   - Key concepts:
     - [ ] Standard (source only) vs extended (src/dst/protocol/port)
     - [ ] Numbered ranges; named ACLs; sequence numbers for editing
     - [ ] Wildcard masks
     - [ ] Implicit deny; top-down first match; placement (standard near destination, extended near source)
     - [ ] Applying to interfaces (in/out) and to vty lines (access-class)
   - Commands: `access-list <n> permit|deny ...`; `ip access-list standard|extended <name>`; `<seq> permit tcp ... eq <port>`; `ip access-group <acl> in|out`; `access-class <acl> in`; `show access-lists`; `show ip interface <if>`
   - Labs:
     - [ ] Write ACLs for 8 written security requirements; test each with permitted and denied traffic; then fix 4 broken ACLs (wrong order, wrong wildcard, wrong direction, wrong interface)
   - Mastery check: Translate a written policy into a correct ACL and placement the first time, and explain hit counters.

19. **4.3 Configure NAT/PAT on IOS XE routers** — Configure · refresh · 6 h · week 16 · domain 4.0
   - Key concepts:
     - [ ] Inside local/global, outside local/global
     - [ ] Static NAT, dynamic NAT with a pool, PAT (overload) on an interface or pool
     - [ ] Faults: inside/outside reversed, ACL not matching, missing route, pool exhausted
   - Commands: `ip nat inside / ip nat outside`; `ip nat inside source static`; `ip nat pool`; `ip nat inside source list <acl> interface <if> overload`; `show ip nat translations`; `show ip nat statistics`; `clear ip nat translation *`
   - Labs:
     - [ ] Edge router with static NAT for a server and PAT for users; four fault tickets
   - Mastery check: Label all four NAT address terms on a capture or translation table; fix a broken PAT config in under 5 minutes.

20. **4.1 Configure local usernames and AAA client settings for device management (TACACS+ and RADIUS)** — Configure · learn · 6 h · week 17 · domain 4.0
   - Key concepts:
     - [ ] Local users: username/secret, privilege levels, line vty and console login local
     - [ ] SSH prerequisites: hostname, domain name, RSA keys, ip ssh version 2, transport input ssh
     - [ ] TACACS+ (TCP 49, encrypts whole payload, separates authN/authZ/accounting) vs RADIUS (UDP 1812/1813, encrypts password only)
     - [ ] Method lists with local fallback; don't lock yourself out
   - Commands: `username <u> privilege 15 secret <pw>`; `aaa new-model`; `tacacs server <name> / address ipv4 / key`; `radius server <name> / address ipv4 / key`; `aaa authentication login default group tacacs+ local`; `aaa authorization exec default group tacacs+ local`; `show aaa servers`; `test aaa group`
   - Labs:
     - [ ] Run a TACACS+ server and FreeRADIUS in containers next to your lab; authenticate a router through each, then kill the server and confirm local fallback
   - Mastery check: Configure AAA with server plus local fallback from memory and explain the TACACS+/RADIUS differences.

21. **4.2 Manage device configuration and software files with secure file transfer (SFTP/SCP)** — Manage · learn · 3 h · week 17 · domain 4.0
   - Key concepts:
     - [ ] SCP server vs client on IOS (needs SSH + AAA authorization)
     - [ ] Backing up running/startup config off-box; copying images; verifying integrity (verify /md5); boot system statements; flash space
   - Commands: `ip scp server enable`; `copy running-config scp://user@host/path`; `copy sftp://user@host/file flash:`; `dir flash:`; `verify /md5 flash:<file>`; `show boot`; `boot system flash:<file>`
   - Labs:
     - [ ] Back up all lab configs to your host over SCP/SFTP; restore one; stage an image and verify its hash
   - Mastery check: Move configs and images to and from a device securely and verify them, without notes.

22. **4.7 Configure Layer 2 security features** — Configure · learn · 10 h · week 18 · domain 4.0
   - Subtopics: 4.7.a DHCP snooping; 4.7.b Dynamic ARP inspection; 4.7.c Storm control; 4.7.d RA guard; 4.7.e Port security
   - Key concepts:
     - [ ] DHCP snooping: trusted vs untrusted ports, binding table, rate limiting, option 82 pitfalls
     - [ ] DAI: validates ARP against the snooping binding table; trust on uplinks; static hosts need ARP ACLs
     - [ ] Storm control: broadcast/multicast/unicast thresholds, shutdown vs trap actions
     - [ ] RA guard: block rogue IPv6 router advertisements on host-facing ports
     - [ ] Port security: max MACs, sticky learning, violation modes protect/restrict/shutdown, err-disable recovery
   - Commands: `ip dhcp snooping / ip dhcp snooping vlan <id> / ip dhcp snooping trust`; `show ip dhcp snooping binding`; `ip arp inspection vlan <id> / ip arp inspection trust`; `show ip arp inspection`; `storm-control broadcast level <pct>`; `storm-control action shutdown|trap`; `ipv6 nd raguard policy <name> / device-role host`; `ipv6 nd raguard attach-policy`; `switchport port-security [maximum|violation|mac-address sticky]`; `show port-security [interface]`
   - Labs:
     - [ ] Enable each feature in turn on an access switch; attack it from a Linux host (rogue DHCP server, ARP spoof, extra MACs, rogue RA) and confirm the block. Check which features your virtual switch image fully supports
   - Mastery check: Configure all five features in the correct dependency order and diagnose a host broken by an over-strict setting.

23. **4.4 Diagnose DNS record issues (A, AAAA, CNAME, MX, NS, and PTR) affecting host, web, and mail server access by name** — Diagnose · leverage · 3 h · week 19 · domain 4.0
   - Key concepts:
     - [ ] Record purposes and resolution chain; CNAME rules
     - [ ] MX priority; NS delegation; PTR and reverse zones
     - [ ] TTL/caching as a cause of 'stale' answers; IPv4 vs IPv6 preference when AAAA is wrong
     - [ ] IOS as a DNS client
   - Commands: `dig / nslookup (each record type)`; `ip domain lookup`; `ip name-server`; `ip domain name`
   - Labs:
     - [ ] Run a small DNS server (CoreDNS/BIND in a container) for your lab; introduce one bad record of each type and diagnose from the client side
   - Mastery check: For a given symptom (web works by IP, not by name; mail bounces; reverse lookup fails), name the record at fault.

24. **4.5 Describe IPsec remote-access and site-to-site VPNs (protocols and transport modes)** — Describe · refresh · 3 h · week 19 · domain 4.0
   - Key concepts:
     - [ ] Site-to-site vs remote-access (IPsec or TLS-based clients)
     - [ ] IKEv1 vs IKEv2; ESP vs AH (ESP provides encryption); tunnel vs transport mode
     - [ ] What IPsec provides: confidentiality, integrity, authentication, anti-replay
     - [ ] Building blocks: encryption, hashing, Diffie-Hellman groups, PSK vs certificates
   - Labs:
     - [ ] Optional: build an IKEv2 site-to-site tunnel between two CSR/Cat8000v routers to anchor the concepts (exam is describe-level)
   - Mastery check: Draw and explain ESP tunnel vs transport packet layouts and when each is used.

25. **5.4 Describe the function of SNMP in network operations** — Describe · refresh · 3 h · week 20 · domain 5.0
   - Key concepts:
     - [ ] Manager/agent, MIB, OID
     - [ ] Get/GetNext/GetBulk/Set, Trap vs Inform; UDP 161 (polling) / 162 (traps)
     - [ ] v2c communities vs v3 (noAuthNoPriv / authNoPriv / authPriv)
   - Commands: `snmp-server community (v2c)`; `snmp-server group / user ... v3 auth ... priv ...`; `snmp-server host`; `snmpwalk (from Linux)`
   - Labs:
     - [ ] Poll a lab router with snmpwalk using v2c then v3 authPriv; receive a trap on your host
   - Mastery check: Explain polling vs traps and why v3 authPriv is the expected choice.

26. **5.6 Interpret syslog message content, severity levels, and facilities** — Interpret · refresh · 3 h · week 20 · domain 5.0
   - Key concepts:
     - [ ] Severities 0-7: Emergency, Alert, Critical, Error, Warning, Notification, Informational, Debugging
     - [ ] Message format %FACILITY-SEVERITY-MNEMONIC: text; timestamps and sequence numbers
     - [ ] logging trap level means 'this level and more severe'; console/buffer/monitor/host destinations
     - [ ] Accurate time matters for correlation (NTP left the blueprint but still underpins this)
   - Commands: `logging host <ip>`; `logging trap <level>`; `logging buffered <size> <level>`; `service timestamps log datetime msec`; `show logging`
   - Labs:
     - [ ] Send lab syslog to a container (rsyslog); generate interface, OSPF and STP events; decode 20 messages
   - Mastery check: Decode any IOS syslog line (facility, severity name/number, meaning) instantly.

27. **5.5 Use configuration management tools such as Ansible to execute commands** — Use · leverage · 6 h · week 21 · domain 5.0
   - Key concepts:
     - [ ] Agentless, SSH-based; control node vs managed nodes
     - [ ] Inventory (groups, host vars); connection: ansible.netcommon.network_cli, ansible_network_os: cisco.ios.ios
     - [ ] Playbooks, tasks, modules (cisco.ios.ios_command, ios_config); ad-hoc commands; idempotency
     - [ ] Reading playbook output (ok/changed/failed)
   - Commands: `ansible-inventory --list`; `ansible <group> -m cisco.ios.ios_command -a "commands='show version'"`; `ansible-playbook -i inventory site.yml [--check]`
   - Labs:
     - [ ] Set up in week 0 with the lab; by week 21: playbook that gathers 'show ip interface brief' from all routers, saves output, and pushes one config change idempotently
   - Mastery check: Read an unfamiliar playbook and predict its output; write one that runs show commands across an inventory group.

28. **5.1 Describe the role of agentic AI in network operations** — Describe · leverage · 2 h · week 21 · domain 5.0
   - Key concepts:
     - [ ] Agent = model + tools + loop + goals; vs a single prompt/response
     - [ ] NetOps uses: triage, log/telemetry correlation, config drafting, change validation
     - [ ] Guardrails: human approval for changes, scoped permissions, audit trails, hallucination risk
   - Labs:
     - [ ] Read Cisco's own material on agentic AI for operations; write a one-paragraph explanation in Cisco's vocabulary
   - Mastery check: Explain where an agent should and should not act autonomously in a change workflow.

29. **5.2 Select a prompt for a generative AI system to support network operations, considering data classification, output format, persona, and instructions** — Select · leverage · 2 h · week 21 · domain 5.0
   - Key concepts:
     - [ ] Data classification: never send secrets, keys or sensitive configs to unapproved tools; redact
     - [ ] Output format specification (table, config snippet, JSON)
     - [ ] Persona and explicit instructions/constraints
     - [ ] Choosing the best of several candidate prompts
   - Labs:
     - [ ] Write 10 multiple-choice 'pick the best prompt' questions for yourself, each failing on exactly one dimension
   - Mastery check: Pick the best prompt from four options and say what is wrong with each of the other three.

30. **Integration** (week 22). Rebuild the full dual-stack topology from blank configs, all domains at once.
31. **Review** (weeks 23-25). Timed practice exams, fault tickets, remediation of the weakest topic IDs, memorization tables (default ADs, syslog 0-7, FHRP virtual MACs, AAA/SNMP ports, IPv4/IPv6 special ranges).

## Cut list

- Topics v2.0 dropped from v1.1: QoS, NTP configuration, TFTP/FTP, REST APIs and JSON, Terraform, WLC GUI configuration, TCP vs UDP comparisons — not on the exam; don't spend time on old v1.1 material that covers them.
- Routing beyond the blueprint: multi-area OSPF design, OSPF authentication (explicitly excluded in 3.3.a), EIGRP, BGP, redistribution — CCNP ENCOR material; defer.
- IPsec configuration depth — 4.5 is describe-level; an optional single tunnel lab is the ceiling.
- Wireless controller configuration and RF site-survey tooling — 1.5 is describe-level; switch-port config for APs (2.2.b) is what's examined.
- Agentic AI frameworks and model internals — 5.1/5.2 test concepts and prompt selection, not building agents.
- Python, NETCONF/RESTCONF and API programming — not in the v2.0 blueprint (beyond Ansible in 5.5); save it for the CCNP/Automation phase.
- Juniper Junos syntax — fine to compare mentally, but drill IOS XE syntax only to avoid cross-contamination under exam time pressure.
- v1.1 practice exams and v1.1-only books — wrong blueprint; use v2.0-mapped material.

## Unaided

None.

## Milestones

- Week 0 (2027-03-08) — Lab build (CML or containerlab with IOS XE/IOL images), Ansible control node, ALTER import, baseline diagnostic quiz. Level: apply. Done when: Lab runs: CML/containerlab topology boots from a tagged git baseline, Ansible ad-hoc 'show version' succeeds against every router, baseline diagnostic quiz score logged.
- Week 1 (2027-03-15) — IPv4 subnetting speed and cabling/interface faults. Level: analyze. Done when: 1.3: 20 mixed subnetting problems in 20 minutes at 100% accuracy; resolve 5 addressing fault tickets without looking at configs. 1.1: Given a 'show interfaces' output, identify the fault (duplex, cabling, optics, err-disable) and the fix in under 2 minutes.
- Week 2 (2027-03-22) — virtualization and management approaches. Level: evaluate. Done when: 1.2: Explain, Cisco-style, when you would choose a VM vs a container for a network function and how its traffic reaches the physical network. 5.3: For a given organization profile, recommend a management approach and defend it.
- Week 3 (2027-03-29) — IPv6 addressing part 1. Level: apply. Done when: 1.4 (part 1): compress/expand any IPv6 address and name its type (GUA, ULA, link-local, multicast); derive the EUI-64 address by hand for 10 MACs and match router output.
- Week 4 (2027-04-05) — IPv6 part 2 and client troubleshooting on three OSes. Level: analyze. Done when: 1.4: Compress/expand any IPv6 address, derive an EUI-64 address by hand, and explain why a host did or did not get a SLAAC address. 1.6: For each OS, state the command that shows address/gateway/DNS and diagnose an APIPA or wrong-gateway client from its output.
- Week 5 (2027-04-12) — Wireless principles. Level: evaluate. Done when: 1.5: Given a scenario (dense office, 2.4 GHz only, poor throughput), choose channels/band/security and justify with RF terms.
- Week 6 (2027-04-19) — DHCPv4 server/relay/client; Domain 1 checkpoint quiz. Level: analyze. Done when: 1.7: Restore DHCP for a broken remote VLAN using only show/debug output.
- Week 7 (2027-04-26) — Trunks, EtherChannel, SVIs. Level: apply. Done when: 2.1: Build the topology from a blank config in under 30 minutes and verify every link with show commands.
- Week 8 (2027-05-03) — Edge ports, PoE, voice; CDP/LLDP. Level: analyze. Done when: 2.2: Given a host type, produce the correct port config from memory and explain the VLAN/tagging behavior. 2.3: Rebuild an unlabeled topology diagram from neighbor output alone.
- Week 9 (2027-05-10) — Rapid PVST+ and the guards. Level: apply. Done when: 2.5: Predict every port role in a 3-4 switch topology before running show commands, with zero errors.
- Week 10 (2027-05-17) — Troubleshooting toolkit and packet capture; Domain 2 checkpoint. Level: analyze. Done when: 2.4: Given a packet capture excerpt, explain what happened and where it failed; resolve an unknown fault in under 10 minutes.
- Week 11 (2027-05-24) — Routing table logic and static routes. Level: analyze. Done when: 3.1: Pick the correct next hop for any destination from a routing table, explaining LPM vs AD vs metric. 3.2: Fix five broken static-route scenarios (IPv4 and IPv6) from show output alone.
- Week 12 (2027-05-31) — OSPFv2. Level: apply. Done when: 3.3 (part 1): OSPFv2 adjacencies Full on every broadcast and point-to-point link of the 4-router lab, DR/BDR placed by priority, router IDs set manually, and each choice explained from show output.
- Week 13 (2027-06-07) — OSPFv3 and OSPF fault tickets. Level: analyze. Done when: 3.3: Bring up dual-stack single-area OSPF from blank configs in 20 minutes; name the cause of a failed adjacency from neighbor state and debug output.
- Week 14 (2027-06-14) — HSRP/VRRP; Domain 3 checkpoint. Level: apply. Done when: 3.4: From 'show standby brief' / 'show vrrp brief', state which router forwards and what changes after a given failure.
- Week 15 (2027-06-21) — ACLs. Level: apply. Done when: 4.6: Translate a written policy into a correct ACL and placement the first time, and explain hit counters.
- Week 16 (2027-06-28) — NAT/PAT. Level: analyze. Done when: 4.3: Label all four NAT address terms on a capture or translation table; fix a broken PAT config in under 5 minutes.
- Week 17 (2027-07-05) — AAA with TACACS+/RADIUS; SCP/SFTP. Level: apply. Done when: 4.1: Configure AAA with server plus local fallback from memory and explain the TACACS+/RADIUS differences. 4.2: Move configs and images to and from a device securely and verify them, without notes.
- Week 18 (2027-07-12) — Layer 2 security features. Level: analyze. Done when: 4.7: Configure all five features in the correct dependency order and diagnose a host broken by an over-strict setting.
- Week 19 (2027-07-19) — DNS diagnosis and IPsec concepts. Level: analyze. Done when: 4.4: For a given symptom (web works by IP, not by name; mail bounces; reverse lookup fails), name the record at fault. 4.5: Draw and explain ESP tunnel vs transport packet layouts and when each is used.
- Week 20 (2027-07-26) — SNMP and syslog; Domain 4 checkpoint. Level: understand. Done when: 5.4: Explain polling vs traps and why v3 authPriv is the expected choice. 5.6: Decode any IOS syslog line (facility, severity name/number, meaning) instantly.
- Week 21 (2027-08-02) — Ansible, agentic AI, prompt selection; Domain 5 checkpoint. Level: apply. Done when: 5.5: Read an unfamiliar playbook and predict its output; write one that runs show commands across an inventory group. 5.1: Explain where an agent should and should not act autonomously in a change workflow. 5.2: Pick the best prompt from four options and say what is wrong with each of the other three.
- Week 22 (2027-08-09) — Full build from blank configs: dual-stack campus + edge (all domains). Level: create. Done when: Full dual-stack campus + edge rebuilt from blank configs in one session; every service (DHCP, OSPF, FHRP, NAT, AAA, syslog, SNMP) verified with show output saved to outputs/.
- Week 23 (2027-08-16) — Mixed fault tickets; full-length timed practice exam #1. Level: analyze. Done when: Timed full-length practice exam #1 taken; every miss tagged with its blueprint topic ID; 10 mixed fault tickets resolved.
- Week 24 (2027-08-23) — Remediate weakest topics from ALTER data; timed practice exam #2. Level: analyze. Done when: Weakest three topic IDs re-drilled until their mastery checks pass; timed practice exam #2 at or above target score.
- Week 25 (2027-08-30) — Final review: memorization tables, subnetting speed, light labs; book exam for September 6-17. Level: apply. Done when: Final review checklist complete (memorization tables, 20 subnets in 20 min at 100%); exam booked for September 6-17.
