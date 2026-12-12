---
title: Expiry, invalidation and stampedes
minutes: 13
summary: Set expiry times with jitter, invalidate on change, and stop a popular key from sending a flood of requests to the database.
---

There are two hard problems in caching: knowing when a copy is stale, and surviving the moment many requests find it missing at once. Both are solved by habits you can apply to any cache.

## What you will learn

- Time to live and why every key needs one
- Invalidating on write
- The stampede problem
- Jitter, locks and serving stale data
- Caching misses and errors

## Give every key a time to live

A TTL bounds how stale data can be and stops the cache growing forever. Choose it from the business tolerance: a product description might be fine for an hour, a stock level for seconds. Keys with no TTL are a common cause of full memory.

## Invalidate on change

When data changes you can delete or update the cached copy. Deleting is safer than updating, because the next read rebuilds it from the source. The danger is a race: a slow reader loads old data, a writer updates and deletes the key, then the slow reader stores the old value. A short TTL limits how long such a mistake lasts.

## The stampede

A popular key expires. In the same second a thousand requests miss and all query the database. The database slows, requests take longer, and more pile up. This is a **cache stampede** or thundering herd, and it can take down a database that was fine a moment before.

## Defences

- **Jitter**: add a random amount to each TTL so many keys do not expire together.
- **Request coalescing or a lock**: let one request rebuild the value while others wait or use the old one.
- **Serve stale while revalidating**: return the expired value and refresh it in the background.
- **Early refresh**: refresh a hot key shortly before it expires.

```python
ttl = 300 + random.randint(0, 60)
cache.set(key, value, ttl=ttl)
```

## Cache misses and errors too

If a lookup finds nothing in the database, store that fact for a short time so repeated lookups for a missing item do not hit the database each time. This is **negative caching**. Do not cache error responses for long, or one failure becomes a lasting outage.

```diagram
title: Expiry, invalidation and stampedes
node: t | TTL with jitter | 0 | 0 | Spreads expiry. | Mass expiry. | service
node: l | Lock or coalescing | 1 | 0 | One rebuild. | Many rebuilds. | security
node: s | Stale while refresh | 2 | 0 | Serves old copy. | Waits. | store
node: d | Database | 3 | 0 | Protected. | Overloaded. | store
edge: t | l
edge: l | s
edge: s | d
```

## Incident: The midnight stampede

> **Incident:** Every night at midnight the database spiked and pages failed.

```console
$ redis-cli ttl home:feed
-2
(this is a simulated illustration, not a real incident)
(this is a simulated illustration, not a real incident)
```

All keys had been given the same 24 hour TTL when a batch job warmed the cache at midnight, so they expired together the next midnight. Adding jitter and refreshing the hottest keys early removed the spike.

## Common mistakes

- Giving thousands of keys the same TTL.
- Storing keys with no TTL at all.
- Updating the cache on write instead of deleting.
- Caching errors for a long time.
- Letting every miss rebuild the value at once.

```quiz
Q: Why add jitter to a TTL?
+ So many keys do not expire at the same moment
- To make keys shorter :: Jitter changes the lifetime, not the key length.
- To encrypt the value :: Jitter is unrelated to encryption.
- To remove the need for TTL :: TTL is still required.
> Staggered expiry avoids a sudden wave of misses.

Q: What is a cache stampede?
+ Many requests miss at once and all hit the database
- The cache runs out of disk :: That is a capacity problem.
- The database replicates twice :: That is unrelated to cache misses.
- A key is renamed :: Renaming is not a stampede.
> A hot key expiring turns into a spike of database load.

Q: Why is deleting a cache entry on write often safer than updating it?
+ The next read rebuilds it from the source of truth
- Deleting is always faster for the database :: Speed is not the reason.
- Updates are not allowed in Redis :: Updates are allowed but can race.
- Deleting saves network traffic for all clients :: Traffic is not the main reason.
> A rebuild reads the current data and avoids storing a mistake.

Q: What is negative caching?
+ Storing the fact that an item does not exist for a short time
- Caching only errors for a year :: Errors should not be cached for long.
- Deleting all keys :: This is a flush, not negative caching.
- Disabling the cache :: That is the opposite.
> It stops repeated lookups for a missing item hitting the database.
```

```cards
What does jitter do? :: Randomises expiry so keys do not all expire together
Name two stampede defences :: Locking or coalescing, serving stale, early refresh
Delete or update on write? :: Delete is usually safer
What is negative caching? :: Caching that something is absent
```
