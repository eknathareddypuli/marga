---
title: Databases on Kubernetes
summary: Decision checklist, CloudNativePG objects, PostgreSQL recovery and failover commands.
module: k8s-databases
---

## Run it here or buy it

| Question | Lean towards managed if |
|----------|-------------------------|
| Who is on call for it | The team is small or new to databases |
| RPO and RTO | They are tight and untested |
| Storage latency | You cannot benchmark it |
| Upgrades | The path is unclear |

## What the platform must give

| Need | How |
|------|-----|
| Stable identity | StatefulSet or an operator |
| Stable resources | Requests equal limits |
| Survive drains | PodDisruptionBudget |
| Survive a zone | Anti affinity across zones |
| Recovery | Tested backups and WAL archive |

## PostgreSQL commands

| Job | Command |
|-----|---------|
| Archiver status | `SELECT * FROM pg_stat_archiver;` |
| Replication state | `SELECT * FROM pg_stat_replication;` |
| Replica delay | `SELECT now() - pg_last_xact_replay_timestamp();` |
| Old transactions | `SELECT pid, now() - xact_start FROM pg_stat_activity;` |

## Services made by the operator

| Service | Points at |
|---------|-----------|
| NAME-rw | The primary, reads and writes |
| NAME-ro | Replicas, reads only |
| NAME-r | Any instance |

## Handy commands

```bash
kubectl get cluster -n data
```

```bash
kubectl get pods -n data -o wide
```

```bash
kubectl get pdb -n data
```

## Database warnings

> **Warning:** Never run a production database without a restore you have tested. Failover is not a backup.

> **Warning:** Archive failures fill the disk with write ahead log. Alert on archiver errors and disk growth.

> **Warning:** Set a disruption budget before node upgrades. A drain that removes two replicas at once can cause an outage.

> **Warning:** Do not promote a replica that is far behind without checking what you will lose.

## More commands

```bash
kubectl cnpg status CLUSTER -n NAMESPACE
```

```bash
kubectl get backups.postgresql.cnpg.io -n NAMESPACE
```

```bash
kubectl logs CLUSTER-1 -n NAMESPACE --tail=50
```
