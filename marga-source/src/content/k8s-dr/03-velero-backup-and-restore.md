---
title: Velero backup and restore
minutes: 13
summary: Back up Kubernetes objects and volumes with Velero schedules, restore into another cluster, and keep backups safe from the cluster they protect.
---

Velero backs up Kubernetes resources and volume data to object storage, and restores them into the same cluster or a different one. It works on managed clusters where you cannot touch etcd, which makes it the usual tool for application level recovery.

## What you will learn

- What Velero stores and where
- One time backups and schedules
- Volume data: snapshots and file system backup
- Restoring, including to another cluster
- Hooks for consistent databases

## How it works

Velero runs a server in the cluster and a command line tool. A backup asks the API server for the selected resources, writes them as files to an object storage bucket called the **backup storage location**, and for volumes either asks the cloud or CSI driver for a snapshot or copies the data with a file system backup. A restore reads that bucket and recreates the objects. Because the backup lives in the bucket, it survives the loss of the cluster.

## Backups and schedules

```bash
velero backup create shop-manual --include-namespaces shop --snapshot-volumes
velero backup get
velero backup describe shop-manual --details
```

A **Schedule** creates backups on a cron expression with a time to live. Keep it in Git like any other manifest.

```yaml
apiVersion: velero.io/v1
kind: Schedule
metadata:
  name: shop-nightly
  namespace: velero
spec:
  schedule: "0 2 * * *"
  template:
    includedNamespaces:
      - shop
    snapshotVolumes: true
    ttl: 720h0m0s
    storageLocation: default
```

## Volume data

Velero can use **CSI snapshots** through the snapshot API, or a native cloud snapshot plugin, or a **file system backup** that copies files from the volume into the bucket, which is portable between clouds but slower. Snapshots are fast and usually stay in the same region unless you copy them, so decide whether you need the data in another region. Check which volumes are covered with `velero backup describe --details`, because a volume that is not covered is silently missing from the backup.

## Restore

```bash
velero restore create --from-backup shop-manual --namespace-mappings shop:shop-restored
velero restore describe shop-manual-20261201020000 --details
velero restore logs shop-manual-20261201020000 | tail -20
```

Restoring into a different namespace is a safe way to test without touching production. To restore into another cluster, install Velero there with read access to the same bucket, and the backup appears in `velero backup get`. Objects that already exist are skipped by default, so a restore to a running cluster does not overwrite them unless you choose a policy for that.

## Consistent databases

A volume snapshot of a running database is crash consistent, which usually recovers but is not guaranteed. For application consistency use **hooks**: annotations that run a command in the pod before the backup, such as freezing writes or flushing, and after it. For serious databases prefer the database's own backup method, described in later lessons, and use Velero for everything around it.

## Keep the backups safe

Give Velero write access to the bucket and no delete rights where the storage allows it, and turn on object lock or versioning. Use a bucket in a separate account. Encrypt the bucket. Monitor the metrics and alert on failed or partially failed backups, and on the age of the latest successful backup.

```diagram
title: Velero backup and restore
node: c | Cluster | 0 | 0 | Resources and volumes. | Cluster deleted. | service
node: v | Velero server | 1 | 1 | Runs backups and restores. | Silent partial failures. | process
node: b | Bucket | 2 | 1 | Object storage, other account. | Same account. | store
node: n | New cluster | 1 | 2 | Restores from the bucket. | Missing plugin or CRDs. | service
edge: c | v
edge: v | b
edge: b | n
```

## Incident: A partially failed backup nobody read

> **Incident:** A restore after an outage found that the database volume had never been included.

```console
$ velero backup get | tail -3
NAME             STATUS            ERRORS   WARNINGS   CREATED
shop-20261130    PartiallyFailed   2        0          2026-11-30 02:00:04
shop-20261129    PartiallyFailed   2        0          2026-11-29 02:00:03
(this is a simulated illustration, not a real incident)
```

The snapshot plugin lacked permission for the volume type, so every nightly backup was partial for weeks. The team fixed the permissions, added an alert on any non Completed backup, and added a monthly restore test of the database volume.

## Common mistakes

- Ignoring PartiallyFailed backups
- Backup bucket in the same account as the cluster
- Trusting a snapshot of a busy database without hooks
- Restoring for the first time during an outage
- No retention limit on schedules

```quiz
Q: Where does Velero store backups?
+ In object storage
- In etcd :: No.
- On the node :: No.
- In a ConfigMap :: No.
> The bucket outlives the cluster.

Q: What does a Velero Schedule do?
+ Creates backups on a cron expression with a retention
- Restores pods :: No.
- Scales nodes :: No.
- Rotates certificates :: No.
> Keep it in Git.

Q: How can you test a restore safely?
+ Restore into another namespace or cluster
- Delete production first :: No.
- Skip the test :: No.
- Restore into kube-system :: No.
> Namespace mapping avoids collisions.

Q: What gives application consistency for a database?
+ Hooks or the database's own backup method
- A larger bucket :: No.
- More replicas :: No.
- A faster schedule :: No.
> Crash consistent is not guaranteed.
```

```cards
Velero :: Backs up Kubernetes objects and volumes to object storage
Backup storage location :: The bucket that holds backups
Schedule :: A recurring backup definition
File system backup :: Copying volume files into the bucket
Hook :: A command run in a pod around a backup
```
