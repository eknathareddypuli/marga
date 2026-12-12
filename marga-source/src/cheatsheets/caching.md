---
title: Caching and Redis
summary: Cache patterns, TTL habits, eviction policies, persistence settings and the commands to check a Redis server.
module: caching
---

## Patterns
| Pattern | Reads | Writes | Risk |
|---|---|---|---|
| Cache-aside | Check cache, fill on miss | Write database, delete key | Stale for a short time |
| Write-through | Always fresh | Cache and database together | Slower writes |
| Write-behind | Fast | Cache first, save later | Loss if the cache fails |

## Eviction policies
| Policy | Behaviour |
|---|---|
| noeviction | Writes fail at the limit |
| allkeys-lru | Drop least recently used, any key |
| allkeys-lfu | Drop least frequently used, any key |
| volatile-ttl | Drop keys with the nearest expiry |

## Check a server
```bash
redis-cli info memory | egrep "used_memory_human|maxmemory_human"
redis-cli info stats | egrep "keyspace_hits|keyspace_misses|evicted_keys"
redis-cli --bigkeys
redis-cli slowlog get 5
redis-cli --scan --pattern "session:*" | head
```

## Habits
- Every key has a TTL with jitter.
- Delete on change, do not update.
- Hit ratio and evictions on a dashboard.
- Never run KEYS in production.

## Inspect a Redis server
```bash
redis-cli INFO memory
redis-cli INFO stats
redis-cli INFO persistence
```

## Find big and slow keys
```bash
redis-cli --bigkeys
redis-cli --memkeys
redis-cli SLOWLOG GET 10
```

## Safe key scans and expiry
```bash
redis-cli --scan --pattern 'session:*' | head
redis-cli TTL session:1234
redis-cli CONFIG GET maxmemory-policy
```

## Replication and failover checks
```bash
redis-cli INFO replication
redis-cli ROLE
redis-cli -p 26379 SENTINEL masters
```

## Hit ratio by hand
```bash
redis-cli INFO stats | grep -E 'keyspace_(hits|misses)'
redis-cli INFO stats | grep evicted_keys
```

## Warnings

> **Warning:** `KEYS *` blocks Redis while it scans every key. Use `SCAN` with a count instead.

> **Warning:** `FLUSHALL` deletes every key on the server with no prompt. Check the connection first and never run it on a shared cache.

> **Warning:** A cache with no `maxmemory` can grow until the host kills it. Set a limit and an eviction policy on purpose.

> **Warning:** Do not store data only in the cache unless you accept losing it. Replication is asynchronous and a failover can drop recent writes.
