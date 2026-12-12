## A StatefulSet with no disruption budget
level: mid
A node pool upgrade drained all three database pods within minutes.

```text
$ kubectl get pdb -n data
No resources found in data namespace.
```
? What should protect the replicas?
+ A PodDisruptionBudget, zone spread and a health check between node drains
- More nodes
- A bigger volume
why: Drains must remove one pod at a time and wait for replication to catch up.

## The unpinned database image
level: mid
An operator upgrade moved a cluster to a new PostgreSQL minor image and a query plan regressed.

```text
$ kubectl get cluster shop-db -n data -o jsonpath='{.status.image}'
ghcr.io/cloudnative-pg/postgresql:17.4
```
? What should the manifest do?
+ Pin the image by tag and digest and test updates on a copy first
- Leave the default image
- Delete the operator
why: Pinning keeps upgrades under your control.

## The disk that filled with WAL
level: senior
WAL archiving failed for two days and the primary disk filled and stopped accepting writes.

```text
$ psql -c "SELECT failed_count, last_failed_time FROM pg_stat_archiver;"
 failed_count |      last_failed_time
--------------+----------------------------
         4120 | 2026-12-02 10:14:33+00
```
? What should you add?
+ Alerts on archive failures and disk growth, and working credentials for the archive
- Turn off archiving
- Delete WAL files by hand
why: Failed archiving silently fills the disk, so watch it.

## The replica promoted far behind
level: senior
After a failover the new primary was missing eleven minutes of orders.

```text
$ psql -h shop-db-r -c "SELECT now() - pg_last_xact_replay_timestamp() AS replay_delay;"
  replay_delay
----------------
 00:11:07.3321
```
? What change reduces this risk?
+ Synchronous replication with standbys and reports moved to a separate replica
- Promote the oldest replica
- Ignore lag alerts
why: Synchronous replication protects committed data and heavy queries should not run on the failover target.

## Autovacuum blocked for a month
level: mid
A forgotten open transaction stopped vacuum and the main table grew until queries slowed.

```text
$ psql -c "SELECT pid, now() - xact_start AS age, state FROM pg_stat_activity WHERE xact_start IS NOT NULL ORDER BY age DESC LIMIT 1;"
  pid  |       age       |        state
-------+-----------------+---------------------
 24811 | 31 days 04:12:09 | idle in transaction
```
? What prevents it?
+ Set an idle transaction timeout and alert on old transactions
- Restart the database weekly
- Disable autovacuum
why: Long transactions hold back cleanup, so bound them.
