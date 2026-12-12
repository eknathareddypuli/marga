## What is cache-aside?
level: junior
The application checks the cache first. On a miss it reads the database and stores the result with a TTL. It is simple and the cache can be lost without losing data, since the database stays the source of truth.

## What is a cache stampede and how do you stop it?
level: mid
A hot key expires and many requests miss together and hit the database. I add jitter to TTLs, let one request rebuild while others wait or use the stale value, and refresh hot keys early.

## Which eviction policy would you use and why?
level: mid
For a pure cache allkeys-lru or allkeys-lfu so old entries make room. If Redis holds data that must not be dropped I use noeviction and alert on memory, so writes fail loudly instead of silently losing keys.

## Is Redis replication a backup? What can you lose in a failover?
level: senior
No. Replication is asynchronous and copies mistakes. Writes acknowledged by the primary but not yet on the replica are lost in a failover. I measure lag, accept a small loss where possible and use persistence and separate backups for data that matters.

## How do you make an application survive the cache going down?
level: senior
Short timeouts, a fallback to the database limited by a circuit breaker or rate limit, and a staged warm up after the restart, so the database never takes the full load at once.
