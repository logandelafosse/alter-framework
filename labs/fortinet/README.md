# Fortinet lab (tier 1: free home lab)

The lab for `courses/fortinet-sdwan-nse4-nse5`. A single FortiGate-VM trial runs on KVM with two WAN links and one LAN. The trial allows one VM per FortiCloud account, so run 8.0 for weeks 1-7 (NSE 4), then decommission it and rebuild on 7.6 for weeks 8-12 (NSE 5). FortiManager waits until week 8.

```
                     Internet
                        │
        ┌──────── Fedora host (NAT, netem) ────────┐
   fgt-wan1 10.101.0.0/24                 fgt-wan2 10.102.0.0/24
        │ port1 (DHCP)                           │ port2
        └──────────────── FortiGate-VM ──────────┘
                           │ port3
                 fgt-lan 10.0.1.0/24 (isolated, host .254)
                           └─ lan-client (podman, netshoot)
```

## Setup

1. **Accounts and images.** Create a FortiCloud account at support.fortinet.com. Enroll in the free self-paced *FortiOS 8.0 Administrator* and *SD-WAN Core Administrator* courses on training.fortinet.com. Under Support > Downloads > VM Images, pick FortiGate, KVM, then download the 8.0 and 7.6 `FGT_VM64_KVM-*.zip` images.
2. **Host prep** (once): `sudo labs/fortinet/host-setup.sh`, then log out and back in.
3. **Networks:** `labs/fortinet/lab net-up`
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
| `lab client up` / `lab client sh` | A LAN host to test DHCP, policies, NAT and web filtering from |
| `lab netem wan1 80ms 1%` | Make WAN1 slow and lossy for SD-WAN health checks |
| `lab netem wan2 down` / `clear` | Fail WAN2, then restore it |
| `lab gui <vm> [port]` | Forwards `0.0.0.0:8443` to the GUI. On Fedora Workstation the default firewalld zone already allows ports 1025-65535 |
| `lab status` | Networks, VMs, shaping and client at a glance |

Save each lab's config backup as text in `courses/fortinet-sdwan-nse4-nse5/outputs/`.
