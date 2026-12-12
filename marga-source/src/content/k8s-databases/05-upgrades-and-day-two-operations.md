---
title: Upgrades and day two operations
minutes: 12
summary: Plan minor and major database upgrades, patch the operator and Kubernetes under a running database, and build the routine checks that keep it healthy.
---

Installing a database is a day. Running it for years is the work. Upgrades, node maintenance, capacity growth and routine checks decide whether a database on Kubernetes stays boring, which is the goal.

## What you will learn

- Minor and major PostgreSQL upgrades
- Rolling updates and node maintenance
- Upgrading the operator and Kubernetes
- Capacity and cost routines
- A weekly and a quarterly checklist

## Minor upgrades

A minor release, for example from 17.3 to 17.4, contains fixes and keeps the on disk format. An operator can roll it: update the replicas one at a time, then switch over to a replica and update the old primary. Applications see one short failover. Do it regularly, since security fixes arrive in minor releases, and test on a copy of the cluster first.

## Major upgrades

A major upgrade changes the storage format and needs a method. `pg_upgrade` converts the data directory in place and is fast, especially with the link option, but needs downtime and a tested rollback. **Logical replication** to a new cluster on the new version lets you switch with only seconds of downtime, at the cost of extra setup and care for sequences and schema changes. Some operators automate one of these methods, and the support varies by operator version, so read the documentation of the version you run. Rehearse the whole upgrade on a restored copy of production, measure the time and compare query plans before and after.

## Node and Kubernetes maintenance

Cluster upgrades drain nodes. A disruption budget keeps one disruption at a time, and the operator moves the primary before its node is drained. Check replication health between nodes. Use a dedicated node pool for databases with a slower, deliberate upgrade schedule. After an upgrade, confirm the replicas are in sync and that backups still run.

## Operator upgrades

The operator is a controller with its own releases and its own compatibility with Kubernetes and PostgreSQL versions. Read the release notes for changes that restart instances or change defaults. Upgrade it in a test cluster first, then in production, and pin the version in your tooling.

## Capacity

Watch disk use, growth per week, and connection and CPU saturation. Expand volumes before they reach 80 percent. Look at table and index bloat, and at autovacuum health, since a long running transaction can stop it and make tables grow. Review slow queries monthly. Resize requests as the data grows, and reconsider storage class and instance size at planned times, not during incidents.

```sql
SELECT relname, n_dead_tup, last_autovacuum
FROM pg_stat_user_tables
ORDER BY n_dead_tup DESC
LIMIT 10;
```

## Checklists

Weekly: confirm the last backup and archive succeeded, replication lag is low, disk growth is as expected, no restarts occurred without cause, and alerts were handled. Quarterly: run a restore drill, rehearse a failover, review users and access, review the upgrade plan for the operator, Kubernetes and PostgreSQL, and update the runbook. Keep the checklists in the repository and tick them in a ticket, so they cannot be forgotten.

## Know when to move

Revisit the decision from the first lesson each year. If the team spends too much time on database operations, or an incident exposed a weak spot, moving a critical database to a managed service is a normal and healthy decision.

```diagram
title: Upgrades and day two operations
node: t | Test copy | 0 | 1 | Restore, upgrade, compare plans. | Skipped. | process
node: m | Minor roll | 1 | 0 | Replicas first, then switchover. | No budget. | service
node: j | Major upgrade | 1 | 2 | pg_upgrade or logical replication. | No rollback. | security
node: c | Checks | 2 | 1 | Weekly and quarterly lists. | Forgotten. | observe
edge: t | m
edge: t | j
edge: m | c
edge: j | c
```

## Incident: Autovacuum blocked for a month

> **Incident:** A forgotten open transaction stopped vacuum, and the main table grew until queries slowed.

```console
$ psql -c "SELECT pid, now() - xact_start AS age, state FROM pg_stat_activity WHERE xact_start IS NOT NULL ORDER BY age DESC LIMIT 1;"
  pid  |       age       |        state
-------+-----------------+---------------------
 24811 | 31 days 04:12:09 | idle in transaction
(this is a simulated illustration, not a real incident)
```

A reporting tool kept a transaction open. The team set `idle_in_transaction_session_timeout`, alerted on transactions older than an hour, vacuumed the table in a quiet window, and added dead tuple counts to the weekly checklist.

## Common mistakes

- Upgrading production without a rehearsal on a restore
- Major upgrade with no rollback path
- Upgrading the operator at the same time as the database
- Ignoring autovacuum and bloat
- No scheduled checklist

```quiz
Q: What changes in a PostgreSQL major upgrade?
+ The on disk storage format
- Only the logo :: No.
- The Kubernetes version :: No.
- The node pool :: No.
> It needs pg_upgrade or logical replication.

Q: How does logical replication help a major upgrade?
+ It allows a switch with seconds of downtime
- It removes backups :: No.
- It needs no testing :: No.
- It upgrades the operator :: No.
> A new cluster is kept in sync until the switch.

Q: What stops autovacuum from cleaning dead rows?
+ A long open transaction
- A small table :: No.
- A replica :: No.
- A backup :: No.
> Set an idle transaction timeout.

Q: What should you do before a production upgrade?
+ Rehearse on a restored copy and measure
- Skip testing :: No.
- Upgrade everything at once :: Risky.
- Disable backups :: No.
> Time and plans must be known.
```

```cards
Minor upgrade :: A release that keeps the storage format
Major upgrade :: A release that changes the storage format
pg_upgrade :: Converts a data directory to a new major version
Autovacuum :: Background cleanup of dead rows
Bloat :: Wasted space in tables and indexes
```
