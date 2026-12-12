## The cache that slowed the page
level: mid
A new cache had a hit ratio of 3 percent because keys held a timestamp.

```text
$ redis-cli info stats | grep keyspace
keyspace_hits:1204
keyspace_misses:98011
```
? What is the fix?
+ Remove the unique value from the key so requests share entries
- Add more memory
- Switch off the database
why: A cache only helps when repeated requests use the same key.

## The midnight spike
level: mid
Every key had the same 24 hour TTL and expired together.

```text
$ redis-cli ttl home:feed
-2
```
? What prevents it?
+ Add jitter to TTLs and refresh hot keys early
- Remove all TTLs
- Restart Redis at midnight
why: Staggered expiry stops many misses landing together.

## Writes rejected as out of memory
level: mid
Redis used noeviction and sessions failed to save at maxmemory.

```text
$ redis-cli set test 1
(error) OOM command not allowed when used memory > maxmemory.
```
? What is the best response?
+ Add a TTL to old keys, raise memory and alert before the limit
- Switch off authentication
- Delete the database
why: noeviction fails writes, so memory must be watched and bounded.

## Writes missing after failover
level: senior
The replica lagged behind the primary when it failed.

```text
$ redis-cli info replication | grep master_repl_offset
master_repl_offset:991204
slave_repl_offset:990871
```
? What explains the loss?
+ Replication is asynchronous so recent writes were not on the replica
- Sentinel deleted them
- AOF is always off
why: Acknowledged writes can be missing on a replica.

## The noon restart
level: senior
Redis restarted empty at peak and the database failed.

```text
$ redis-cli info keyspace
# Keyspace
(empty)
```
? What should be done next time?
+ Restart off peak, pre-load hot keys and limit fallback load
- Restart more often
- Remove timeouts
why: A cold cache sends full traffic to the database.
