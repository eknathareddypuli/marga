---
title: Storage, WAL archiving and backups
minutes: 14
summary: Choose storage for database latency, ship the write ahead log to object storage, and recover to a point in time with base backups.
---

A database is only as safe as its last good backup and as fast as its storage. This lesson uses PostgreSQL to show how storage choice, continuous archiving and base backups combine to give point in time recovery.

## What you will learn

- Storage classes, volume types and what to test
- How the write ahead log protects data
- Base backups plus WAL archiving
- Point in time recovery
- Verifying backups with restores

## Storage

Databases care about latency and about fsync that really reaches stable media. Network volumes are durable and move between nodes, but add latency, and have throughput and IOPS limits that depend on size and type. Local NVMe is fast but the data is tied to the node, so you need replicas for durability. Test with the database's own tool, for example `pgbench` for PostgreSQL, and with `fio` for the raw volume, before you choose. Use a storage class with volume expansion enabled, and a reclaim policy that does not delete data when a claim is removed by mistake.

## The write ahead log

PostgreSQL writes every change to the **write ahead log**, or WAL, before it changes data files. After a crash it replays the log. Replicas stream the same log from the primary. Because the log is a complete ordered record of changes, shipping it to object storage lets you rebuild the state at any moment after a base backup.

## Base backup plus WAL

A **base backup** is a full copy of the data directory taken while the database runs. **WAL archiving** copies each finished log segment to storage in another location. Together they give two things: a restore to the end of the archive, and a restore to any chosen time in between. The RPO is the time since the last archived segment, so frequent archiving and a short segment timeout keep it small.

```sql
SHOW archive_mode;
SHOW archive_timeout;
SELECT last_archived_wal, last_archived_time, failed_count FROM pg_stat_archiver;
```

An increasing `failed_count` means archiving is broken and the disk will fill with unarchived WAL. Alert on it.

## Operators and backups

An operator handles base backups and archiving for you and keeps the schedule in a manifest. With CloudNativePG a scheduled backup uses a cron expression that has six fields, because it includes seconds. The way backups reach object storage has changed between operator versions, with a plugin based approach replacing the older built in settings, so follow the documentation for the version you run.

```yaml
apiVersion: postgresql.cnpg.io/v1
kind: ScheduledBackup
metadata:
  name: shop-db-nightly
  namespace: data
spec:
  schedule: "0 0 2 * * *"
  backupOwnerReference: self
  cluster:
    name: shop-db
```

## Point in time recovery

To recover, you create a new cluster that bootstraps from the backup and replays WAL up to a target. The target can be a timestamp, a transaction ID or a named restore point. The usual use is "restore to one minute before the bad delete". Always recover into a **new** cluster so you can inspect the data, copy out what you need and avoid overwriting good data.

```yaml
apiVersion: postgresql.cnpg.io/v1
kind: Cluster
metadata:
  name: shop-db-recovered
  namespace: data
spec:
  instances: 1
  storage:
    size: 50Gi
  bootstrap:
    recovery:
      source: shop-db
      recoveryTarget:
        targetTime: "2026-12-01 09:41:00+00"
  externalClusters:
    - name: shop-db
```

The manifest above shows the shape only. The external cluster needs the connection to the backup object store, which depends on how you configured backups.

## Verify

A backup is only proven by a restore. Schedule a job that restores the latest backup into a scratch cluster, runs a few queries such as a row count and the newest timestamp, records the time taken, and deletes the scratch cluster. Alert if it fails, and compare the restore time with the RTO.

## Encryption and access

Encrypt backups at rest, restrict who can read the bucket, and keep the bucket in a separate account with object lock. Remember that backups contain every row, so treat them as production data in access reviews.

```diagram
title: Storage, WAL archiving and backups
node: p | Primary | 0 | 1 | Writes WAL, then data files. | Slow volume. | store
node: a | WAL archive | 1 | 0 | Segments copied to object storage. | Archiving failing. | store
node: b | Base backup | 1 | 2 | Full copy on a schedule. | Never restored. | store
node: r | Recovery cluster | 2 | 1 | Base plus WAL to a target time. | Wrong target. | process
edge: p | a
edge: p | b
edge: a | r
edge: b | r
```

## Incident: The disk that filled with WAL

> **Incident:** WAL archiving failed for two days, and the primary's disk filled up and stopped accepting writes.

```console
$ psql -c "SELECT failed_count, last_failed_time FROM pg_stat_archiver;"
 failed_count |      last_failed_time
--------------+----------------------------
         4120 | 2026-12-02 10:14:33+00
(this is a simulated illustration, not a real incident)
```

The object storage credentials had expired. PostgreSQL keeps unarchived WAL, so the volume grew until it was full. The team renewed the credentials with workload identity, alerted on archive failures and disk growth, and set the storage class to allow expansion for emergencies.

## Common mistakes

- Backups taken but never restored
- Ignoring archive failure counts
- Restoring over the live cluster
- Backups in the same account and bucket as the cluster
- Storage chosen without a benchmark

```quiz
Q: What does WAL archiving add to a base backup?
+ The ability to recover to a chosen point in time
- Faster queries :: No.
- Smaller tables :: No.
- Automatic upgrades :: No.
> The log records every change after the base.

Q: Where should you recover a database to?
+ A new cluster
- Over production :: Risky.
- The same volume :: Risky.
- A log file :: No.
> Inspect and copy out what you need.

Q: What happens if WAL archiving keeps failing?
+ The disk fills with unarchived WAL
- Nothing :: Not true.
- Queries speed up :: No.
- Tables shrink :: No.
> Alert on failed_count.

Q: What proves a backup works?
+ A restore test with checks
- A green job status :: Not enough.
- A large file :: Not enough.
- An old date :: No.
> Test restores on a schedule.
```

```cards
WAL :: Write ahead log of all changes
Base backup :: A full copy of the data directory
PITR :: Point in time recovery using base plus WAL
archive_timeout :: Maximum time before a WAL segment is archived
Volume expansion :: Growing a volume without recreating it
```
