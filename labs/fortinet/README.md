# Fortinet lab (tier 1: free home lab)

The lab for `courses/fortinet-sdwan-nse4-nse5`. A single FortiGate-VM trial runs on KVM with two WAN links and one LAN. The trial allows one VM per FortiCloud account, so run 8.0 for weeks 1-7 (NSE 4), then decommission it and rebuild on 7.6 for weeks 8-12 (NSE 5). FortiManager waits until week 8.

```
                       Internet
                          │
           Fedora host ── libvirt "default" NAT (192.168.124.0/24)
                          │ up
                ┌──────── isp VM (NAT, DHCP, DNS, netem) ────────┐
           wan1 │ 10.101.0.1                         10.102.0.1 │ wan2
      fgt-wan1 10.101.0.0/24 (host .254)      fgt-wan2 10.102.0.0/24 (host .254)
                │ port1 .50 (DHCP)                         .50 │ port2
                └──────────────────── FortiGate-VM ─────────────┘
                                          │ port3
                            fgt-lan 10.0.1.0/24 (isolated, host .254)
                                          │ lan
                                  lan-client VM ── mgmt on "default" (SSH only, no route)
```

Nothing in day-to-day use needs sudo. `isp` and `lan-client` are small Debian VMs. The lab script reaches both as root over SSH with `~/.ssh/alter-lab`, and `lab netem` runs `tc` inside `isp`. The host keeps `.254` on each FortiGate network, so the GUI forward and SSH reach the FortiGate directly even while a WAN is down.

## Setup

1. **Accounts and images.** Create a FortiCloud account at support.fortinet.com. Enroll in the free self-paced *FortiOS 8.0 Administrator* and *SD-WAN Core Administrator* courses on training.fortinet.com. Under Support > Downloads > VM Images, pick FortiGate, KVM, then download the 8.0 and 7.6 `FGT_VM64_KVM-*.zip` images.
2. **Host prep** (once): `sudo labs/fortinet/host-setup.sh`, then log out and back in.
3. **Networks and helper VMs:**
   ```
   labs/fortinet/lab net-up
   curl -fLO --output-dir labs/fortinet/images/debian https://cloud.debian.org/images/cloud/trixie/latest/debian-13-genericcloud-amd64.qcow2
   labs/fortinet/lab isp up              # first boot installs packages, about a minute
   ```
   Check the image against `SHA512SUMS` from the same folder. `lab client up` builds the LAN host the same way. It gets a LAN address once the FortiGate serves DHCP on port3.
4. **8.0 trial test:**
   ```
   labs/fortinet/lab create fgt80 ~/Downloads/FGT_VM64_KVM-v8.0.*.zip
   labs/fortinet/lab console fgt80       # admin / empty password, set a new one
   labs/fortinet/lab gui fgt80           # open from any device on the LAN or Tailscale
   ```
   Sign in to the GUI with your FortiCloud account to activate the permanent trial. Then run `get system status` on the console. Record the result in the course's `progress.md`: the license is valid, or it shows *Invalid* and you fall back to 7.6 (`lab destroy fgt80`, then decommission its serial in FortiCloud before you register another).
5. **SSH key for the scenario runner:** on the console, `config system admin`, `edit admin`, `set ssh-public-key1 "<contents of ~/.ssh/alter-lab.pub>"`, `end`. Make the key once with `ssh-keygen -t ed25519 -N "" -C lab -f ~/.ssh/alter-lab`. Its public key fits on one line; FortiOS rejects a key split across lines, which is what a copy from a phone does to a long RSA key. Check it with `ssh -i ~/.ssh/alter-lab admin@$(labs/fortinet/lab ip fgt80) get system status`.
6. **Baseline:** shut the VM down, `lab snapshot fgt80 clean`. Later, `lab reset fgt80 clean` takes you back. Before the snapshot, turn off CLI paging (`config system console`, `set output standard`, `end`), or `--More--` cuts off long output the scenario checks read. Scenarios start from this snapshot, so keep it at port1 DHCP, the SSH key and paging off.

## Lab scenarios

Fault tickets aimed at what you missed, built with the `build-lab-scenario` skill and stored in the course's `scenarios/`. `node labs/fortinet/scenario.mjs validate|run|check <course> <file> --vm fgt80` proves, starts and checks one.

## Day to day

| Command | Use |
|---|---|
| `lab up` / `lab down` | Start everything in order (networks, isp, fgt80, lan-client), or shut it all down |
| `lab isp up` / `lab client up` | Start the helper VMs (built on first use) |
| `lab client sh` / `lab client sh 'curl -I https://example.com'` | A LAN host to test DHCP, policies, NAT and web filtering from (curl, dig, traceroute, mtr, iperf3, tcpdump) |
| `lab client renew` | Drop the LAN lease and ask the FortiGate for a new one |
| `lab netem wan1 80ms 1%` | Make WAN1 slow and lossy for SD-WAN health checks |
| `lab netem wan2 down` / `clear` | Fail WAN2, then restore it |
| `lab gui <vm> [port]` | Forwards `0.0.0.0:8443` to the GUI. On Fedora Workstation the default firewalld zone already allows ports 1025-65535 |
| `lab isp sh` | The upstream router, for captures (`tcpdump -ni wan1`) and its DHCP leases |
| `lab status` | Networks, VMs, shaping and the client's LAN address at a glance |

Save each lab's config backup as text in `courses/fortinet-sdwan-nse4-nse5/outputs/`.
