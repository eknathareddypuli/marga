---
title: Why and where to cache
minutes: 12
summary: Choose what to cache and where, compare cache-aside, write-through and write-behind, and measure whether a cache helps.
---

A cache keeps a copy of something expensive to compute or fetch, closer to where it is used. It trades freshness and complexity for speed and lower load. It works best on data that is read often and changes rarely.

## What you will learn

- Which data is a good candidate
- Cache-aside, write-through and write-behind
- Layers from browser to database
- Hit ratio and what it tells you
- What a cache must never be

## Pick the right data

Good candidates are read far more than written, costly to produce, and tolerant of being a little stale: product pages, profile lookups, query results, rendered fragments. Poor candidates are data that changes every second or must always be exact, such as account balances at the moment of a payment.

## Three patterns

**Cache-aside**: the application checks the cache, on a miss reads the database and stores the result. It is simple and the most common. **Write-through**: every write goes to the cache and the database together, so reads stay fresh but writes are slower. **Write-behind**: writes go to the cache and are saved to the database later, which is fast but can lose data if the cache fails before the save.

```python
value = cache.get(key)
if value is None:
    value = db.load(key)
    cache.set(key, value, ttl=300)
```

## Layers

Caches exist at many levels: the browser, a CDN, a reverse proxy, the application, a shared cache such as Redis, and the database buffer pool. The closer to the user, the faster and the harder to invalidate. A common mistake is adding a layer when a closer one already solves the problem.

## Measure the hit ratio

The hit ratio is hits divided by hits plus misses. A ratio near 90 percent or more usually means the cache pays off, and a low ratio means the cache costs memory and a network trip for little. Watch it per key type, since one busy type can hide a poor one.

## A cache is not the source of truth

Treat a cache as disposable. The system must still be correct if the cache is empty, even if slower. If losing the cache loses data, it is acting as a database and needs to be run as one.

```diagram
title: Why and where to cache
node: a | Application | 0 | 0 | Asks the cache. | Skips it. | service
node: c | Cache | 1 | 0 | Fast copy. | Stale data. | store
node: d | Database | 2 | 0 | Source of truth. | Overloaded on misses. | store
node: m | Hit ratio | 3 | 0 | Shows value. | Unmeasured. | security
edge: a | c
edge: c | d
edge: d | m
```

## Incident: The cache that made things slower

> **Incident:** A team added Redis to a list page and latency rose.

```console
$ redis-cli info stats | grep keyspace
keyspace_hits:1204
keyspace_misses:98011
(this is a simulated illustration, not a real incident)
(this is a simulated illustration, not a real incident)
```

The keys included a timestamp, so every request was a new key and almost every read missed. The extra network trip made the page slower. Removing the timestamp from the key raised the hit ratio above 90 percent.

## Common mistakes

- Caching data that changes every second.
- Putting a timestamp or random value in the cache key.
- Never measuring the hit ratio.
- Using write-behind for data that cannot be lost.
- Treating the cache as the only copy of data.

```quiz
Q: Which data is the best cache candidate?
+ Product details that are read often and change rarely
- A bank balance at the moment of payment :: It must be exact, so staleness is dangerous.
- A counter that changes every millisecond :: It would be invalid almost immediately.
- Data that is read once :: A cache only helps repeated reads.
> Read heavy, slow changing data gets the most value.

Q: What is the risk of write-behind?
+ Writes can be lost if the cache fails before they are saved
- Reads become slower :: Reads are usually fast with write-behind.
- The database is always overloaded :: Write-behind reduces direct database writes.
- Keys cannot expire :: Expiry is separate from the write pattern.
> Data in the cache but not yet in the database has no copy elsewhere.

Q: A cache has a hit ratio of 3 percent. What is the likely issue?
+ Keys are not reused, perhaps because they include a unique value
- The cache is too fast :: Speed does not lower the ratio.
- The database is too small :: Database size does not change the ratio.
- TTL is too long :: A long TTL normally raises the ratio.
> A low ratio means repeated requests are not finding each other.

Q: How should a system behave if the cache is empty?
+ It should still be correct, just slower
- It should stop working :: A cache must be disposable.
- It should return empty results :: That would be wrong data.
- It should delete the database :: This is never a valid response.
> Correctness cannot depend on cache contents.
```

```cards
What is cache-aside? :: The application checks the cache first and fills it on a miss
Write-through? :: Writes go to cache and database together
Hit ratio formula? :: Hits divided by hits plus misses
Is a cache the source of truth? :: No, it must be disposable
```
