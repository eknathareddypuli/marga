---
title: etcd backup and restore
minutes: 14
summary: Snapshot etcd on a self managed control plane, verify the snapshot, and restore a cluster from it step by step.
---

etcd holds every object in a self managed Kubernetes cluster. If you lose all etcd members and have no snapshot, you lose the cluster state. Taking and restoring snapshots is a core administrator skill and a regular exam task.

## What you will learn

- When you need etcd backups and when you do not
- Taking and verifying a snapshot
- Restoring into a new data directory
- Multi member restore rules
- What an etcd restore does not bring back

## Do you own etcd?

On a kubeadm or other self managed cluster the control plane runs etcd and you must back it up. On managed services such as EKS, AKS and GKE, the provider operates etcd and you cannot reach it. There you back up manifests from Git and with a tool such as Velero, and you back up volumes separately. Know which case you are in before you plan.

## Taking a snapshot

On a kubeadm control plane node, etcd listens with TLS and the client certificates are under `/etc/kubernetes/pki/etcd`.

```bash
export ETCDCTL_API=3
etcdctl --endpoints=https://127.0.0.1:2379 \
  --cacert=/etc/kubernetes/pki/etcd/ca.crt \
  --cert=/etc/kubernetes/pki/etcd/server.crt \
  --key=/etc/kubernetes/pki/etcd/server.key \
  snapshot save /backup/etcd-$(date +%F-%H%M).db
etcdutl snapshot status /backup/etcd-2026-12-01-0200.db --write-out=table
```

The status output shows the hash, revision and total keys. Copy the file off the node to storage in another account, and encrypt it, since it contains your Secrets. Run the snapshot on a schedule, for example every 30 minutes with a retention policy, and alert if the last good snapshot is older than the RPO.

## Restoring

Restore creates a new data directory from the snapshot. Newer etcd releases use `etcdutl` for this, and older ones used `etcdctl`, so check your version. Stop the API server and etcd first so nothing writes during the restore.

```bash
sudo mv /etc/kubernetes/manifests/kube-apiserver.yaml /tmp/
sudo mv /etc/kubernetes/manifests/etcd.yaml /tmp/
sudo etcdutl snapshot restore /backup/etcd-2026-12-01-0200.db --data-dir /var/lib/etcd-restored
sudo sed -i 's#/var/lib/etcd$#/var/lib/etcd-restored#' /tmp/etcd.yaml
sudo mv /tmp/etcd.yaml /etc/kubernetes/manifests/
sudo mv /tmp/kube-apiserver.yaml /etc/kubernetes/manifests/
```

The static pod manifest for etcd points a hostPath volume at the data directory, so change that path and the kubelet starts etcd with the restored data. Wait for the API server, then run `kubectl get nodes` and `kubectl get pods -A`.

## Multi member clusters

With three members, restore the same snapshot on every member with its own name and peer URLs, using the initial cluster flags, and start them together. A cluster restored from a snapshot is a new cluster with new member IDs. Practice this on a test cluster, because the exact flags depend on how you built it.

## What is not in etcd

etcd stores objects, not the data inside your volumes, not the container images and not the node operating systems. After a restore, objects that refer to volumes will reappear while the volume contents may be missing or newer than the snapshot. Pods may be scheduled onto nodes that no longer exist. Plan to reconcile after the restore: check nodes, volumes and anything with external side effects such as load balancers.

## Prefer rebuild when you can

If everything is in Git and the data is in managed databases, rebuilding a cluster from code can be faster and cleaner than an etcd restore. Keep the snapshot for the cases where the state in the cluster is the only copy, and keep both paths tested.

```diagram
title: etcd backup and restore
node: e | etcd members | 0 | 1 | Hold all cluster objects. | Quorum lost. | store
node: s | Snapshot | 1 | 0 | etcdctl snapshot save. | Never verified. | process
node: o | Offsite copy | 2 | 0 | Encrypted, other account. | Same node. | store
node: r | Restore | 1 | 2 | etcdutl into a new data dir. | Wrong path in manifest. | security
edge: e | s
edge: s | o
edge: o | r
edge: r | e
```

## Incident: A snapshot nobody could restore

> **Incident:** During a drill the team found their nightly snapshots were empty files.

```console
$ ls -l /backup | tail -2
-rw-r--r-- 1 root root 0 Dec  1 02:00 etcd-2026-12-01-0200.db
-rw-r--r-- 1 root root 0 Nov 30 02:00 etcd-2026-11-30-0200.db
(this is a simulated illustration, not a real incident)
```

A certificate had been rotated and the backup job failed silently while the cron job still exited with success. The job now checks the status output, compares the size with the previous snapshot, and a monitor alerts when no valid snapshot exists within the RPO.

## Common mistakes

- Treating a managed cluster as if you owned etcd
- Snapshots never verified or restored
- Keeping the snapshot on the node it protects
- Restoring without stopping the API server
- Forgetting that volumes are not in etcd

```quiz
Q: What command takes an etcd snapshot?
+ etcdctl snapshot save
- kubectl backup :: Does not exist.
- etcdutl delete :: No.
- kubeadm dump :: No.
> Use the TLS flags of your cluster.

Q: Why encrypt etcd snapshots?
+ They contain Secrets
- They are huge :: Not the reason.
- They are public :: No.
- They expire :: No.
> Treat a snapshot as sensitive.

Q: What changes in the etcd static pod manifest after restore?
+ The data directory path
- The image name :: Not needed.
- The node name :: Not needed.
- The API version :: Not needed.
> It must point at the restored directory.

Q: What does an etcd snapshot not contain?
+ The contents of persistent volumes
- Deployments :: It has them.
- Secrets :: It has them.
- ConfigMaps :: It has them.
> Back up volumes separately.
```

```cards
etcd :: The key value store holding cluster state
snapshot save :: Writes a point in time copy of etcd
etcdutl :: Offline etcd tool used for snapshot restore
Static pod :: A pod run by the kubelet from a manifest file
Quorum :: A majority of members needed for etcd to work
```
