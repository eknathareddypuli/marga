---
title: K3s and edge Kubernetes
summary: Install flags, ports, snapshot and restore commands, and an edge site checklist.
module: k3s-edge
---

## Install and join
```bash
curl -sfL https://get.k3s.io | sh -
curl -sfL https://get.k3s.io | K3S_TOKEN=secret sh -s - server --cluster-init
curl -sfL https://get.k3s.io | K3S_URL=https://k3s.example.internal:6443 K3S_TOKEN=secret sh -
```

## Ports between nodes
| Port | Use |
|---|---|
| 6443 TCP | API server |
| 8472 UDP | Flannel VXLAN |
| 10250 TCP | kubelet |
| 2379, 2380 TCP | etcd between servers |

## Backup and restore
```bash
sudo k3s etcd-snapshot save --name before-upgrade
sudo k3s etcd-snapshot ls
sudo k3s server --cluster-reset --cluster-reset-restore-path=/path/to/snapshot
```

## Edge site checklist
- Three servers, or one server with a tested rebuild.
- Datastore chosen before data arrives.
- Images pre-loaded or mirrored on site.
- Volume data backed up apart from etcd snapshots.
- Heartbeat alert for a silent site.

## Check the cluster
```bash
sudo k3s kubectl get nodes -o wide
sudo systemctl status k3s
sudo journalctl -u k3s --since "1 hour ago" | tail -20
```

## Offline and mirrored images
```bash
sudo ls /var/lib/rancher/k3s/agent/images/
sudo cat /etc/rancher/k3s/registries.yaml
sudo k3s ctr images ls | head
```

## Upgrade a node with a plan
```bash
kubectl -n system-upgrade get plans
kubectl cordon edge-node-1
kubectl drain edge-node-1 --ignore-daemonsets
```

## Uninstall
```bash
sudo /usr/local/bin/k3s-uninstall.sh
sudo /usr/local/bin/k3s-agent-uninstall.sh
```

## Warnings

> **Warning:** `curl ... | sh -` runs a script from the internet as root. Pin `INSTALL_K3S_VERSION` and read the script before using it on a real site.

> **Warning:** `--cluster-reset` replaces the cluster membership. Run it on one server only, with the others stopped.

> **Warning:** Never delete `/var/lib/rancher/k3s/server/db` by hand. Take a snapshot first and keep a copy off the machine.

> **Warning:** Opening 10250 or 6443 to the internet exposes the kubelet and the API. Limit them to the site network or a VPN.
