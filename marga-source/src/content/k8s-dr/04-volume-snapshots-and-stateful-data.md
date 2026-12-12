---
title: Volume snapshots and stateful data
minutes: 12
summary: Use the CSI snapshot API to protect persistent volumes, restore from them, and understand what a snapshot does and does not guarantee.
---

Stateless pods are easy to recover because the code is in an image. The hard part of recovery is data. Kubernetes has a standard snapshot API that lets you take a point in time copy of a volume and create a new volume from it.

## What you will learn

- The three snapshot objects
- Taking a snapshot and restoring from it
- Crash consistent and application consistent
- Why snapshots alone are not backups
- Stateful sets and zone failures

## The snapshot API

If your CSI driver supports snapshots, three object kinds appear. A **VolumeSnapshotClass** names the driver and its settings. A **VolumeSnapshot** is a request to snapshot one PersistentVolumeClaim. A **VolumeSnapshotContent** is the cluster scoped record of the real snapshot in the storage system. The snapshot controller and the external snapshotter sidecar make it work, and many managed clusters install them for you.

```yaml
apiVersion: snapshot.storage.k8s.io/v1
kind: VolumeSnapshot
metadata:
  name: db-before-upgrade
  namespace: shop
spec:
  volumeSnapshotClassName: csi-snapclass
  source:
    persistentVolumeClaimName: data-db-0
```

## Restoring

You restore by creating a new PVC whose data source is the snapshot. The old volume is left alone, so you can compare, and then point the workload at the new one.

```yaml
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: data-db-restored
  namespace: shop
spec:
  accessModes:
    - ReadWriteOnce
  resources:
    requests:
      storage: 50Gi
  dataSource:
    name: db-before-upgrade
    kind: VolumeSnapshot
    apiGroup: snapshot.storage.k8s.io
```

The new volume must be at least as large as the snapshot, and normally uses the same storage class and zone constraints as the driver requires.

## Consistency

A snapshot is taken at the block level at one moment. A database with data in memory or a half written page may be recoverable from that state, as it would be after a power cut, and that is called **crash consistent**. For **application consistent** snapshots, quiesce the application first, for example by using the database's backup mode or by flushing and locking, then snapshot, then release. Always test that the database starts from a restored snapshot.

## Snapshots are not backups

Many drivers keep snapshots in the same storage system and failure domain as the volume. If the storage system, the account or the region is lost, the snapshots go with it. Treat snapshots as a fast local rollback, and keep a second copy somewhere else, using a backup tool, database level backups to object storage, or a cross region snapshot copy. Remember that deleting a volume claim may delete its snapshots depending on the deletion policy, so check the **deletionPolicy** on the class.

## Stateful sets and zones

A StatefulSet gives each pod its own claim, and a volume in one zone cannot attach in another. A zone failure therefore needs either replicas in other zones with their own volumes, or a restore from a snapshot into a new volume in a healthy zone. Use topology aware volume binding so claims are created where the pod is scheduled, and spread replicas across zones.

## Retention and cost

Snapshots are incremental on most platforms but they still cost money. Set a retention rule, such as 24 hourly and 14 daily copies, delete snapshots of removed environments, and tag them with the owner so they do not live forever.

```diagram
title: Volume snapshots and stateful data
node: p | PersistentVolumeClaim | 0 | 1 | The live volume. | Zone lost. | store
node: s | VolumeSnapshot | 1 | 1 | Point in time copy. | Same failure domain. | process
node: n | New PVC | 2 | 0 | Created from the snapshot. | Wrong size or zone. | store
node: o | Offsite copy | 2 | 2 | Second location. | Not configured. | store
edge: p | s
edge: s | n
edge: s | o
```

## Incident: Snapshots deleted with the volume

> **Incident:** A namespace was deleted by mistake, and the snapshots disappeared along with the volumes.

```console
$ kubectl get volumesnapshotclass csi-snapclass -o jsonpath='{.deletionPolicy}'
Delete
(this is a simulated illustration, not a real incident)
```

The class had a Delete policy, so removing the snapshot objects removed the real snapshots. The team created a second class with Retain for important data, added an offsite backup, and restricted who can delete namespaces.

## Common mistakes

- Calling snapshots backups
- Not testing that the database starts from a restored volume
- Leaving deletionPolicy as Delete for critical data
- Ignoring the zone of the restored volume
- No retention rule

```quiz
Q: What does a VolumeSnapshot request?
+ A point in time copy of a PVC
- A new node :: No.
- A new Service :: No.
- A log export :: No.
> The driver does the work.

Q: How do you restore a snapshot?
+ Create a PVC with the snapshot as dataSource
- Edit the PV by hand :: Not the way.
- Reboot the node :: No.
- Delete the pod :: No.
> The old volume stays unchanged.

Q: What does crash consistent mean?
+ The data looks like after a power cut
- Perfectly flushed :: That is application consistent.
- Encrypted :: Unrelated.
- Compressed :: Unrelated.
> Databases usually recover but test it.

Q: Why keep a copy outside the storage system?
+ Snapshots share the failure domain of the volume
- They are too big :: Not the reason.
- They are public :: No.
- They expire in a day :: No.
> Snapshots are rollback, not backup.
```

```cards
VolumeSnapshot :: A request to snapshot a PVC
VolumeSnapshotClass :: Driver and policy for snapshots
deletionPolicy :: Whether the real snapshot is deleted with the object
Crash consistent :: State as after a sudden power loss
dataSource :: A PVC field that clones a snapshot or volume
```
