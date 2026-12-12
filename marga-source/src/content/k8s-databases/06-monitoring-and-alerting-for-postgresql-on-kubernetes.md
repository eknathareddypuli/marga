---
title: Monitoring and alerting for PostgreSQL on Kubernetes
minutes: 12
summary: Alert on what hurts a database first: replication lag, failing WAL archive, backup age, disk growth, connection saturation and long transactions.
---

A database that is up can still be minutes from an outage. A full disk, an archive that has failed quietly for a week or a connection pool at its limit all look healthy until they do not. The right alerts watch these slow failures.

## What you will learn

- The five signals that precede most database outages
- Replication lag and what it means for failover
- WAL archiving and backup age
- Disk growth and connection saturation
- Alerts that someone can act on

## Signals before outages

Most database incidents announce themselves. Watch these:

- **Replication lag** in bytes and seconds.
- **WAL archive** success, and the age of the last archived segment.
- **Backup age**, the time since the last successful base backup.
- **Disk use** and its growth rate, for data and for WAL.
- **Connections** in use against `max_connections` and pooler limits.
- **Long transactions**, which block cleanup and grow bloat.

## Lag, archive and backup

Lag decides how much data a failover could lose, and whether a replica is safe to promote. A failing archive command makes WAL pile up on the primary disk, because the server cannot recycle a segment it has not archived. That turns a backup problem into a full disk problem.

```sql
SELECT now() - pg_last_xact_replay_timestamp() AS replay_lag;
SELECT archived_count, failed_count, last_archived_time, last_failed_time FROM pg_stat_archiver;
```

Alert when `last_failed_time` is newer than `last_archived_time`, and alert on backup age beyond your RPO, not on the job exit status alone.

## Disk and connections

Alert on projected time to full, not just a percentage. A volume at 70 percent that grows fast is closer to trouble than one at 85 percent that is flat. For connections, compare the number in use with the limit and also watch the pooler queue: waiting clients mean saturation even when the database itself looks calm.

## Alerts people can act on

Each alert should say what is wrong, why it matters and the first command to run. Page for conditions that will cause data loss or outage soon, such as a failing archive or a disk full within hours. Send slower trends, such as bloat growth, to a ticket queue. Tie each alert to a runbook, and remove the ones nobody acts on.

```diagram
title: Monitoring and alerting for PostgreSQL on Kubernetes
node: m | Exporter | 0 | 0 | Exposes metrics. | Missing labels. | service
node: p | Prometheus | 1 | 0 | Stores and evaluates. | No retention. | store
node: a | Alert rule | 2 | 0 | Pages with a runbook. | Noisy. | security
node: r | Runbook | 3 | 0 | First actions. | Out of date. | store
edge: m | p
edge: p | a
edge: a | r
```

## Incident: The archive that failed for nine days

> **Incident:** Disk on the primary was growing and nobody knew why.

```console
$ psql -c "select failed_count,last_failed_time from pg_stat_archiver"
 14212 | 2026-12-09 22:14
(this is a simulated illustration, not a real incident)
(this is a simulated illustration, not a real incident)
```

The storage bucket credential had expired, so every WAL segment failed to archive and stayed on disk. The alert was added on archive failures and on backup age. After the credential was renewed the backlog cleared and the volume dropped.

## Common mistakes

- Alerting only on whether the pod is running.
- Using disk percentage with no growth rate.
- Trusting the backup job exit status and not checking backup age.
- Paging on every small lag spike.
- Writing alerts with no runbook link.

```quiz
Q: Why can a failing WAL archive fill the disk?
+ The server keeps WAL segments until they are archived, so failures make them accumulate
- Archiving compresses data :: Compression does not explain the growth.
- Archive failures delete the database :: They do not delete data. They stop segments being recycled.
- WAL is stored only in memory :: WAL is written to disk files.
> A segment that has not been archived cannot be removed.

Q: Which alert best protects against losing backups quietly?
+ Time since the last successful backup compared with the RPO
- Pod restart count :: Restarts do not show backup health.
- CPU use of the database :: CPU is unrelated to backup success.
- Number of tables :: Table count says nothing about backups.
> Age against a target is a direct measure of recoverability.

Q: Why alert on projected time to full instead of only percent used?
+ Growth rate tells you how long you have to act
- Percent is always wrong :: Percent is useful but incomplete.
- Time is easier to graph :: Ease of graphing is not the reason.
- Disks fill only at night :: Fill patterns vary and do not follow a clock.
> A fast growing 70 percent volume can be more urgent than a flat 85 percent one.

Q: A pooler queue is long but database CPU is low. What does this suggest?
+ Connections or pool limits are saturated, not compute
- The database is idle and healthy :: Waiting clients mean users are being delayed.
- The network cable is broken :: A broken link would cause errors, not only a queue.
- The backup is running :: Backups do not explain a pooler queue by themselves.
> Queued clients are a saturation signal even when CPU looks fine.
```

```cards
Name three database slow failure signals :: Replication lag, archive failures, disk growth, backup age, connection saturation
Which view shows archive health? :: pg_stat_archiver
What should every alert link to? :: A runbook with the first actions
Page or ticket for bloat growth? :: A ticket, since it is a slow trend
```
