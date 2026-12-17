---
title: Immutable systems, edge fleets and datacentre lifecycle
summary: Immutable OS options, update and reboot controls, edge design rules, capacity limits and colocation contract questions.
module: fleet-os-lifecycle
---

## Immutable operating systems
| System | Notes |
|---|---|
| Flatcar | CoreOS style, Ignition, update channels |
| Fedora CoreOS | rpm-ostree, Ignition |
| Talos | No shell, API only, for Kubernetes |
| Bottlerocket | AWS container OS, API settings |

## Update controls
```bash
talosctl -n 10.20.5.12 upgrade --image ghcr.io/siderolabs/installer:v1.8.0
kubectl drain node-12 --ignore-daemonsets --delete-emptydir-data
kubectl uncordon node-12
```

## Edge design rules
- Pull updates, resume downloads, verify hashes
- Install to a spare slot and roll back alone
- Work offline and sync later
- Keep an out of band path

## Capacity checks
| Limit | Question |
|---|---|
| Space | Rack units free |
| Power | Kilowatts per row and feed |
| Cooling | Heat per row |
| Network | Ports and uplinks |

## Colocation contract questions
- Power commitment, density and single feed behaviour
- Remote hands tasks, response time and fees
- Cross-connect fees and carrier choice
- Service credits, access rules and exit terms


## Check update state on a node
```bash
kubectl get nodes -o wide
kubectl drain node-7 --ignore-daemonsets --delete-emptydir-data
kubectl uncordon node-7
```

## Limit reboots to one node at a time
```yaml
concurrency: 1
startTime: "02:00"
endTime: "05:00"
drain: true
```

## Check the running version
```bash
cat /etc/os-release
uname -r
kubectl get nodes -o jsonpath='{.items[*].status.nodeInfo.osImage}'
```

## Power headroom check
```bash
awk -F, 'NR>1 {printf "%s free %.1f kW\n", $1, $2-$3}' power.csv
```

## Roll back an immutable node
```bash
kubectl cordon node-7
kubectl drain node-7 --ignore-daemonsets
# boot the previous image from the other partition, then:
kubectl uncordon node-7
```

## Cautions

> **Danger:** Never let every node reboot at once. Set a concurrency limit before enabling automatic updates.

> **Warning:** Control plane nodes need quorum. Update them one at a time and wait for the member to rejoin.

> **Warning:** Edge sites may not be reachable after a bad update. Test on a canary group first and keep a second network path.

> **Caution:** Capacity is more than rack space. Check power and cooling headroom before you install hardware.
