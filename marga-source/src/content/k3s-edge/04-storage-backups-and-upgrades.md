---
title: Storage, backups and upgrades
minutes: 13
summary: Know what local path storage does and does not protect, take and restore etcd snapshots, and upgrade nodes safely with a plan.
---

A small cluster still holds data you cannot lose. The default storage is node local and not replicated, snapshots are taken on a schedule you must check, and upgrades on remote nodes need a plan that survives a failed step.

## What you will learn

- Local path storage and its risk
- Scheduled etcd snapshots
- Restoring a cluster
- Upgrading with Plans
- Rolling back and staying supported

## Local path storage

The bundled provisioner creates volumes as directories on the node under `/var/lib/rancher/k3s/storage`. The data lives on that one node and is not replicated. If the node dies or the pod moves, the data is gone or unreachable. For data that matters, use replicated storage such as Longhorn, or back up volumes on a schedule.

## Snapshots of the cluster state

With embedded etcd, K3s takes snapshots on a schedule, by default every 12 hours, keeping the last five, in `/var/lib/rancher/k3s/server/db/snapshots`. You can take one on demand and send them to S3 compatible storage.

```bash
sudo k3s etcd-snapshot save --name before-upgrade
sudo k3s etcd-snapshot ls
```

A snapshot saves the cluster objects, not the contents of your volumes.

## Restore

To restore, stop K3s on all servers, then on one server run the reset with the snapshot path, and rejoin the others.

```bash
sudo k3s server --cluster-reset --cluster-reset-restore-path=/var/lib/rancher/k3s/server/db/snapshots/before-upgrade
```

Try this in a lab. A restore you have never run is a guess.

## Upgrades with Plans

The system upgrade controller upgrades nodes through `Plan` objects that say which version to move to and which nodes to select. It cordons and drains each node, upgrades it and uncordons it, one at a time. Upgrade servers before agents, and move one minor version at a time.

## Stay supported

Take a snapshot before every upgrade, test the new version on one site first, and keep the previous binary or an air gapped copy so that you can reinstall the old version if needed.

```diagram
title: Storage, backups and upgrades
node: v | Local volume | 0 | 0 | On one node. | Lost with node. | store
node: s | Snapshot | 1 | 0 | Cluster state. | Not volume data. | store
node: p | Upgrade plan | 2 | 0 | One node at a time. | Skipped version. | service
node: r | Restore test | 3 | 0 | Proves recovery. | Never run. | security
edge: v | s
edge: s | p
edge: p | r
```

## Incident: The snapshot that held no data

> **Incident:** A site lost a node and restored the cluster from a snapshot, but the database was empty.

```console
$ kubectl get pvc
NAME       STATUS   VOLUME   CAPACITY
data-db-0  Pending
(this is a simulated illustration, not a real incident)
(this is a simulated illustration, not a real incident)
```

Snapshots saved the cluster objects, including the claim, but the volume contents lived on the dead node. Volume data was never backed up. The fix was to move databases to replicated storage and add a separate scheduled volume backup.

## Common mistakes

- Assuming a cluster snapshot also saves volume data.
- Using local path storage for data that must survive node loss.
- Never practising a restore.
- Upgrading across two minor versions in one step.
- Upgrading without taking a snapshot first.

```quiz
Q: What does a K3s etcd snapshot contain?
+ The cluster objects and configuration, not the data in volumes
- Every file from every volume :: Volumes are separate and not included.
- Only container images :: Images are stored by containerd, not etcd.
- Only node hardware details :: Snapshots hold API objects, not hardware data.
> You need a separate backup for volume contents.

Q: Why is local path storage risky for important data?
+ Data sits on one node and is not replicated
- It is encrypted with an unknown key :: Encryption is not the issue.
- It cannot be mounted by a pod :: Pods can mount it fine.
- It is deleted every night :: It stays until the volume is removed.
> Losing that node loses the data.

Q: How does the system upgrade controller upgrade nodes?
+ Through Plan objects, draining and upgrading one node at a time
- By deleting the cluster and recreating it :: It performs an in place upgrade.
- By upgrading every node at once :: It goes node by node to keep workloads running.
- By editing etcd files by hand :: It is automated through Plans.
> Plans select nodes and versions, and the controller does the work.

Q: What should you do before an upgrade?
+ Take a snapshot and test the new version on one site first
- Delete old snapshots :: You want them for rollback.
- Disable the firewall :: That adds risk and helps nothing.
- Skip two minor versions :: Skipping versions is unsupported and risky.
> A tested plan and a fresh snapshot make failure recoverable.
```

```cards
Default snapshot schedule? :: Every 12 hours, keeping five
What does a snapshot not include? :: Volume contents
How are nodes upgraded? :: Through Plans and the system upgrade controller
Order of upgrade? :: Servers first, then agents
```
