---
title: Redis memory, eviction and big keys
minutes: 13
summary: Size Redis memory, choose an eviction policy on purpose, avoid big keys and slow commands, and read memory use correctly.
---

Redis keeps its data in memory, so memory is the limit. When it is full, what happens next depends on a setting that many teams never choose. Choosing it on purpose, and avoiding commands that block the server, prevents most Redis incidents.

## What you will learn

- maxmemory and what happens when it is reached
- Eviction policies
- Big keys and slow commands
- Choosing data types
- Reading memory numbers

## maxmemory and eviction

If `maxmemory` is not set, Redis can grow until the operating system kills it. Set it below the machine memory to leave room for the system and for copy-on-write during persistence. When the limit is reached, the `maxmemory-policy` setting decides:

- `noeviction`: writes fail with an error, reads continue.
- `allkeys-lru`: evict the least recently used key of any kind. The usual choice for a pure cache.
- `volatile-lru` and `volatile-ttl`: evict only keys that have a TTL.
- `allkeys-lfu`: evict the least frequently used keys.

## Match the policy to the role

A pure cache fits `allkeys-lru` or `allkeys-lfu`. If Redis also holds data you must not lose, such as sessions or queues, `noeviction` makes writes fail instead of silently dropping them, and you must watch memory closely. With a `volatile-*` policy and keys that have no TTL, nothing can be evicted and writes may fail.

## Big keys and blocking commands

Redis runs commands on a single thread, so one slow command delays everyone. Avoid `KEYS *` and use `SCAN` instead. Deleting a huge key with `DEL` can block, so use `UNLINK`. A single hash or list with millions of entries is a **big key**, slow to read and to replicate. Split it into smaller keys.

```bash
redis-cli --bigkeys
redis-cli --scan --pattern "session:*" | head
```

## Pick the right type

Use hashes for small objects, sorted sets for leaderboards and time ordered data, and sets for membership. A good type reduces both memory and the amount of code. Many small keys with the same prefix cost more memory than one hash.

## Reading memory

`INFO memory` shows `used_memory` and `used_memory_rss`. A large gap with RSS higher means fragmentation. `evicted_keys` rising steadily means the working set no longer fits. Memory that only grows with no evictions suggests keys without a TTL.

```diagram
title: Redis memory, eviction and big keys
node: m | maxmemory | 0 | 0 | Sets the limit. | Unset. | store
node: p | Policy | 1 | 0 | Chooses eviction. | Default noeviction. | service
node: b | Big keys | 2 | 0 | Split up. | Block server. | security
node: i | INFO memory | 3 | 0 | Shows pressure. | Ignored. | store
edge: m | p
edge: p | b
edge: b | i
```

## Incident: The full cache that rejected writes

> **Incident:** Sessions failed to save and users were logged out.

```console
$ redis-cli set test 1
(error) OOM command not allowed when used memory > maxmemory.
(this is a simulated illustration, not a real incident)
(this is a simulated illustration, not a real incident)
```

The server used noeviction and the working set had grown past maxmemory, so writes failed while reads still worked. Because it held sessions, the team raised memory, added a TTL to old keys and set an alert at 80 percent use.

## Common mistakes

- Leaving maxmemory unset on a shared host.
- Using volatile-lru when keys have no TTL.
- Running KEYS * on a production server.
- Storing millions of entries in one key.
- Ignoring evicted_keys until users complain.

```quiz
Q: What does noeviction do when memory is full?
+ Writes fail with an error while reads continue
- It deletes the oldest key :: That is an eviction policy, not noeviction.
- It restarts Redis :: Redis does not restart itself for this.
- It compresses all values :: Redis does not do this automatically.
> It protects data by refusing new writes.

Q: Which policy suits a pure cache?
+ allkeys-lru or allkeys-lfu
- noeviction :: It would fail writes instead of dropping old cache entries.
- volatile-ttl with no TTLs set :: Nothing could be evicted.
- No policy :: The default may be noeviction.
> A cache can drop old entries safely.

Q: Why is KEYS * a problem in production?
+ It blocks the single thread while scanning every key
- It deletes all keys :: It only lists keys.
- It needs a password :: Authentication is unrelated.
- It cannot be run :: It runs, which is the danger.
> Use SCAN to iterate in small steps.

Q: A steady rise in evicted_keys suggests what?
+ The working set no longer fits in memory
- The network is faster :: Network speed is unrelated.
- TTLs are too long :: A long TTL would not by itself raise evictions this way.
- The server clock is wrong :: Clock error is not shown by evictions.
> Evictions mean memory pressure.
```

```cards
Which setting caps memory? :: maxmemory
Safer than KEYS? :: SCAN
Safer than DEL for a huge key? :: UNLINK
Which policy fails writes at the limit? :: noeviction
```
