---
title: Operating and monitoring a cache
minutes: 12
summary: Watch the signals that matter, design the application to survive a cache outage, and warm a cold cache without hurting the database.
---

Most cache incidents are not Redis crashing. They are a cache that was slowly filling, a hit ratio that fell unnoticed, or an application that fell over when the cache did. Monitoring and a safe fallback prevent all three.

## What you will learn

- The five metrics to watch
- Latency and the slow log
- Fallback when the cache is down
- Warming a cold cache
- Naming and ownership of keys

## Five metrics

Watch hit ratio, memory use against maxmemory, evicted keys, connected clients and command latency. Add replication lag and the age of the last snapshot where persistence matters. Alert on a falling hit ratio and on memory above a set percentage, not only on the server being down.

```bash
redis-cli info stats | egrep "keyspace_hits|keyspace_misses|evicted_keys"
redis-cli info memory | egrep "used_memory_human|maxmemory_human"
redis-cli slowlog get 5
```

## Latency and the slow log

Redis is fast, so a slow command stands out. The slow log lists commands that exceeded a threshold, with their duration. Common causes are big keys, `KEYS`, huge sorted set operations and a fork for persistence on a large dataset. Check network latency too, since a remote cache adds a trip for each call.

## Survive a cache outage

Set short timeouts on cache calls so a slow cache does not hold every request. If the cache fails, fall back to the database, but limit the load with a circuit breaker or rate limit, because the database may not handle the full traffic. Serving a degraded response is better than taking everything down.

## Warm a cold cache

After a restart the cache is empty and every request misses. Bring traffic back in steps, or pre-load the hottest keys from a script, and use the stampede defences from the earlier lesson. A restart at peak time is a risk even when Redis comes back in seconds.

## Key hygiene

Use a clear naming scheme such as `service:type:id` and record which team owns each prefix and what its TTL is. Without it nobody dares to delete anything, and memory fills with keys nobody remembers.

```diagram
title: Operating and monitoring a cache
node: m | Metrics | 0 | 0 | Hit ratio, memory. | Unwatched. | store
node: t | Timeouts | 1 | 0 | Short. | Hold requests. | security
node: f | Fallback | 2 | 0 | Limited load. | Overloads db. | service
node: w | Warm up | 3 | 0 | Staged return. | Cold flood. | service
edge: m | t
edge: t | f
edge: f | w
```

## Incident: The restart at peak

> **Incident:** A routine Redis restart at noon made the site fail for ten minutes.

```console
$ redis-cli info keyspace
# Keyspace
(empty)
(this is a simulated illustration, not a real incident)
(this is a simulated illustration, not a real incident)
```

Redis came back in seconds with an empty cache, so every request went to the database, which could not cope. After the incident the team restarted off peak, added a circuit breaker to limit fallback load and pre-loaded the hottest keys before routing traffic back.

## Common mistakes

- Alerting only when Redis is down.
- Having no timeout on cache calls.
- Falling back to the database with no limit.
- Restarting a cache at peak traffic.
- Using key names nobody owns.

```quiz
Q: Which metric warns that a cache is losing value?
+ A falling hit ratio
- A rising number of CPU cores :: Core count is fixed hardware.
- The age of the operating system :: OS age is unrelated.
- The number of dashboards :: Dashboards are not a cache signal.
> Hit ratio shows how often the cache serves a request.

Q: Why set short timeouts on cache calls?
+ A slow cache must not hold every request
- To reduce key size :: Timeouts do not change key size.
- To enable AOF :: AOF is a persistence setting.
- To increase the hit ratio :: Timeouts do not change hits.
> Bounded waits keep the application responsive.

Q: What should a fallback to the database include?
+ A limit such as a circuit breaker so the database is not overloaded
- Unlimited retries :: Retries would amplify load.
- Deleting the cache keys :: Deleting does not help.
- Disabling the database :: That would stop the service.
> The database may not handle full traffic.

Q: What is the safest way to bring a restarted cache back?
+ Pre-load hot keys and return traffic in steps
- Send all traffic at once :: This causes a stampede.
- Restart again immediately :: It does not help.
- Remove all TTLs :: This risks memory growth.
> A gradual return protects the database.
```

```cards
Five metrics to watch? :: Hit ratio, memory, evictions, clients, latency
Where do slow commands show up? :: The slow log
Why a circuit breaker? :: To limit load on the database during fallback
Good key naming? :: service:type:id with an owner and TTL
```
