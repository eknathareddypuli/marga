---
title: Persistence, replication and failover
minutes: 13
summary: Pick RDB or AOF, understand asynchronous replication and lost writes, and choose between Sentinel and Cluster.
---

A cache can be rebuilt, but a Redis that holds sessions, queues or counters cannot. Persistence and replication decide how much you can lose, and failover decides how long you are down. Each has a trade off you should choose consciously.

## What you will learn

- RDB snapshots and the AOF log
- The fsync setting and what it risks
- Asynchronous replication
- Sentinel and Cluster
- What is lost in a failover

## Two ways to persist

**RDB** saves a point in time snapshot at intervals. It is compact and fast to restore, but you lose everything since the last snapshot. **AOF** (append only file) logs every write, so you lose far less, at the cost of a larger file and some write overhead. Many setups use both.

## How much can you lose

With AOF, `appendfsync always` syncs on every write and is the safest and slowest. `everysec`, the common default, loses up to about a second of writes. `no` leaves syncing to the operating system and can lose more. A pure cache may need neither and can simply restart empty.

## Replication is asynchronous

A replica copies the primary but the primary does not wait for it. If the primary fails right after acknowledging a write, that write may never have reached the replica, and it is lost after failover. The `WAIT` command can ask for acknowledgement from replicas, but it does not make Redis strongly consistent.

## Sentinel and Cluster

**Sentinel** watches a primary and its replicas and promotes a replica if the primary fails, but all data still lives on one primary. **Redis Cluster** splits data across many primaries using 16384 hash slots, so you scale writes and memory, and each primary has replicas. Cluster requires clients that follow redirects, and multi key commands only work when the keys share a slot.

## Plan the failover

Test it. Kill the primary on a quiet day and measure the time to recover, what the clients do, and which writes disappeared. Use at least three Sentinels on separate hosts so a majority can agree on the failure.

```diagram
title: Persistence, replication and failover
node: r | RDB snapshot | 0 | 0 | Point in time. | Loses recent writes. | store
node: a | AOF log | 1 | 0 | Logs writes. | Large file. | store
node: s | Replica | 2 | 0 | Async copy. | Lag. | service
node: f | Failover | 3 | 0 | Promotes replica. | Lost writes. | security
edge: r | a
edge: a | s
edge: s | f
```

## Incident: The writes that vanished

> **Incident:** After a failover users reported missing recent changes.

```console
$ redis-cli info replication | grep master_repl_offset
master_repl_offset:991204
slave_repl_offset:990871
(this is a simulated illustration, not a real incident)
(this is a simulated illustration, not a real incident)
```

The replica was behind by a few hundred bytes of writes when the primary died, so those writes were lost. The service accepted a small loss, but now alerts on replication lag and uses WAIT for the few writes that must be safer.

## Common mistakes

- Treating replication as a backup.
- Using appendfsync no for data that matters.
- Running one Sentinel.
- Using multi key commands across slots in Cluster.
- Never testing a failover.

```quiz
Q: What is a limit of RDB persistence?
+ Writes since the last snapshot are lost on a crash
- It cannot be restored :: A snapshot file restores quickly, so this is not a limit.
- It logs every command :: Logging every command is what AOF does, not RDB.
- It needs no disk :: It writes the snapshot to a file on disk, so disk is needed.
> Snapshots are periodic, so the recent past is exposed.

Q: Why can a failover lose writes?
+ Replication is asynchronous, so a write may not have reached the replica
- Replicas delete data on promotion :: Promotion keeps the replica data.
- Sentinel overwrites keys :: Sentinel does not edit data.
- AOF is disabled on replicas by law :: No such rule exists.
> Acknowledged writes can still be missing on the replica.

Q: What does Redis Cluster add compared with Sentinel?
+ It splits data across several primaries using hash slots
- Strong consistency :: It is not strongly consistent.
- No need for replicas :: Replicas are still used for failover.
- Support for all multi key commands :: They only work within one slot.
> Cluster scales memory and writes, Sentinel only manages failover.

Q: How many Sentinels should you run?
+ Three or more on separate hosts, so a majority can agree
- One :: A single Sentinel cannot reach majority and is a single point of failure.
- Two on one host :: Two on one host fail together.
- None :: Failover would be manual.
> Sentinel itself needs quorum.
```

```cards
RDB or AOF for less loss? :: AOF
Common appendfsync setting? :: everysec
How many slots in Redis Cluster? :: 16384
Is replication a backup? :: No, it copies mistakes too
```
