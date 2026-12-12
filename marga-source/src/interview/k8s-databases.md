## Would you run a production database on Kubernetes?
level: junior
It depends. A managed service is the default for a small team and a critical database. Kubernetes makes sense with an operator, tested backups and restores, benchmarked storage, an on call team that can recover it, and a reason such as many small databases or a platform without a managed option.

## Why use an operator instead of a plain StatefulSet?
level: mid
An operator encodes the database specific logic: bootstrapping replicas, promoting one on failure, taking consistent backups and rolling upgrades. A bare StatefulSet gives stable pods and volumes but none of that, so I would have to build and test failover myself.

## How does point in time recovery work in PostgreSQL?
level: mid
A base backup is taken periodically and the write ahead log is archived continuously. To recover I restore the base backup into a new cluster and replay archived WAL up to a chosen time or transaction. I always restore into a new cluster, and prove the process with scheduled restore tests.

## What is split brain and how do you prevent it?
level: senior
Two nodes both accept writes as primary, which corrupts data. Prevention is fencing the old primary so it cannot take writes if it returns, plus a cluster manager that promotes only one replica. Synchronous replication adds protection against losing committed transactions during failover.

## How do you upgrade PostgreSQL to a new major version with little downtime?
level: senior
Logical replication to a new cluster on the new version, then switch applications over in seconds, or pg_upgrade for a faster in place conversion with a short outage. I rehearse on a restored copy of production, compare query plans, keep a rollback path and upgrade the operator separately.
