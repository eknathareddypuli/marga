---
title: Failover, replication lag and connection pooling
minutes: 13
summary: Understand how a PostgreSQL primary fails over, measure replication lag, avoid split brain, and use a connection pooler so applications do not exhaust the database.
---

High availability for a database means that when the primary fails, a replica takes over quickly and without losing committed data. It also means the applications reconnect and do not overload the new primary. Each part has a number you should know.

## What you will learn

- How failover works and what fencing prevents
- Synchronous and asynchronous replication
- Measuring replication lag
- Connection pooling with PgBouncer
- Testing failover on purpose

## Failover

A cluster manager notices that the primary is unhealthy, chooses the most up to date replica, promotes it, and repoints the read write service. A good operator also **fences** the old primary, which means it makes sure the old primary cannot accept writes if it comes back, since two primaries accepting writes is called **split brain** and corrupts data. Time to failover is usually tens of seconds, and clients see errors until they reconnect.

## Synchronous or asynchronous

With **asynchronous** replication the primary commits without waiting for replicas, so a failure can lose the last few transactions. With **synchronous** replication the primary waits for at least one replica to confirm, so no committed transaction is lost, at the price of extra write latency and a dependence on that replica. Choose by the RPO. For financial data use synchronous, with at least two replicas so one failure does not stall writes. For less critical data, asynchronous with an alert on lag is common.

## Replication lag

Lag is how far a replica is behind. A replica that is far behind returns stale reads, and is a poor choice for promotion. Measure it on the primary in bytes, and on the replica in time.

```sql
SELECT application_name, state, sync_state,
       pg_wal_lsn_diff(pg_current_wal_lsn(), replay_lsn) AS lag_bytes
FROM pg_stat_replication;
```

```sql
SELECT now() - pg_last_xact_replay_timestamp() AS replay_delay;
```

Causes of growing lag are long running queries on the replica that conflict with replay, a slow replica volume, a network limit, and bulk writes on the primary. Alert when lag passes your freshness requirement, and send read queries that need fresh data to the primary.

## Connection pooling

Each PostgreSQL connection is a process that uses memory, so thousands of connections from many pods waste resources and can exhaust `max_connections`. A pooler such as **PgBouncer** sits between applications and the database and shares a small number of server connections among many clients. In **transaction** mode a server connection is held only for the length of a transaction, which gives the best sharing, but features that rely on session state, such as session level prepared statements and advisory locks, need care. The operator can run the pooler for you as a separate resource.

```text
[databases]
shop = host=shop-db-rw port=5432 dbname=shop

[pgbouncer]
pool_mode = transaction
max_client_conn = 2000
default_pool_size = 20
```

Size the pool from the database's capacity, not from the number of pods. A rule of thumb is a small multiple of the CPU cores of the primary.

## Application behavior

Applications must handle failover. Use connection retry with backoff, short timeouts, and idempotent writes or transactions that can be retried safely. Keep connection strings pointing at the stable service names. Test that the application recovers by itself, without a restart, when the primary changes.

## Test it

Practice failover in a test cluster and then in production at a quiet time. Delete the primary pod, measure how long writes fail, check that no data was lost, and that the old primary rejoins as a replica. Record the numbers and compare them with the RTO. Do the same for a zone failure.

```diagram
title: Failover, replication lag and connection pooling
node: a | Applications | 0 | 1 | Retry with backoff. | Many idle connections. | client
node: b | PgBouncer | 1 | 1 | Shares server connections. | Session features break. | service
node: p | Primary | 2 | 0 | Accepts writes. | Failed, unfenced. | store
node: r | Replica | 2 | 2 | Promoted on failure. | Far behind. | store
edge: a | b
edge: b | p
edge: p | r
```

## Incident: The replica that was promoted far behind

> **Incident:** After a failover the new primary was missing eleven minutes of orders.

```console
$ psql -h shop-db-r -c "SELECT now() - pg_last_xact_replay_timestamp() AS replay_delay;"
  replay_delay
----------------
 00:11:07.3321
(this is a simulated illustration, not a real incident)
```

The replica had lagged for hours because of a long analytics query on it, and replication was asynchronous. The team moved reporting to a dedicated replica, switched the orders database to synchronous replication with two standbys, and alerted when any replica is more than 30 seconds behind.

## Common mistakes

- No fencing of the old primary
- Asynchronous replication for data that cannot be lost
- Reports on the replica used for failover
- Pool sizes based on pod count
- Applications that need a restart after failover

```quiz
Q: What is split brain?
+ Two nodes both accepting writes as primary
- Two replicas in two zones :: No.
- A slow query :: No.
- A full disk :: No.
> Fencing prevents it.

Q: What does synchronous replication protect?
+ Committed transactions from being lost on failover
- Query speed :: It costs speed.
- Disk space :: No.
- Image size :: No.
> It waits for a replica to confirm.

Q: Why use a connection pooler?
+ Many clients share a few server connections
- It encrypts data :: No.
- It stores backups :: No.
- It replaces replicas :: No.
> Each connection is a process.

Q: What should applications do on failover?
+ Retry with backoff and reconnect by service name
- Crash :: No.
- Cache the IP :: No.
- Stop writing forever :: No.
> They should recover without a restart.
```

```cards
Failover :: Promoting a replica when the primary fails
Fencing :: Preventing the old primary from accepting writes
Replication lag :: How far a replica is behind
PgBouncer :: A lightweight PostgreSQL connection pooler
Transaction pooling :: Holding a server connection only per transaction
```
