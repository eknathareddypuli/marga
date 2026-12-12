---
title: Restore drills and regional failover
minutes: 13
summary: Prove recovery works with scheduled restore drills, and design the order, traffic switch and checks for failing over to another region.
---

A backup that was never restored is a guess. The final step of disaster recovery is practice: restore real backups into a clean place, time it, fix what broke, and repeat on a calendar.

## What you will learn

- What a restore drill is and how often to run one
- A drill script with timing and checks
- Ordering a regional failover
- Moving traffic with DNS and health checks
- Failing back and updating the plan

## The drill

A **restore drill** takes the latest backup and rebuilds the service in an isolated place, for example a new namespace, a new cluster or a separate account. You measure the actual recovery time and the age of the restored data, and compare them with the RTO and RPO. Run one per quarter for important systems, and after any large change in how they are built. Treat each drill as a test with a pass or fail result and a written report.

## A drill script

Automating the drill makes it repeatable and removes the excuse that it takes too long. This sketch restores a namespace with Velero, waits for readiness and runs a smoke test.

```bash
set -euo pipefail
start=$(date +%s)
backup=$(velero backup get --output json | jq -r '.items | map(select(.status.phase=="Completed")) | sort_by(.metadata.creationTimestamp) | last | .metadata.name')
velero restore create "drill-$(date +%Y%m%d)" --from-backup "$backup" --namespace-mappings shop:shop-drill --wait
kubectl -n shop-drill rollout status deploy/web --timeout=600s
curl -fsS http://web.shop-drill.svc/health
echo "restored $backup in $(( $(date +%s) - start )) seconds"
```

Add a data check, such as the newest order timestamp in the restored database, to measure the real RPO. Delete the drill namespace at the end, and keep the report.

## Failover order

In a regional failover the order matters. Confirm the failure is real and decided by a named person. Stop writes in the failed region if it is still reachable. Promote the data stores in the recovery region, since everything depends on them. Scale up the application tier there, check health and dependencies, and only then move traffic. Make each step a runbook entry with an owner, a command and a check.

## Moving traffic

Traffic moves with DNS, a global load balancer or an anycast service. DNS needs a low time to live set before the incident, because caches hold records for the old value. Health checks and weighted or failover records can shift traffic automatically, but automatic failover of stateful systems can cause split brain, so many teams automate detection and keep the final data promotion a human decision. Test that clients really follow the new address.

## Dependencies you forget

Secrets and keys must exist in the recovery region. Container images must be available there, so replicate the registry. Identity providers, certificate authorities, message queues and third party endpoints may be single region. Quotas in the recovery region may be too low to run the whole service, so request them in advance. A drill finds these gaps one at a time.

## Failing back

Returning to the original region needs its own plan: resynchronize the data, check for writes that happened only in the recovery region, schedule the move in a quiet period and switch back gradually. After every drill or real event, update the plan and the runbooks, and record what changed.

```diagram
title: Restore drills and regional failover
node: d | Decision | 0 | 1 | A named person declares failover. | Nobody owns the call. | external
node: s | Data promotion | 1 | 0 | Recovery region becomes primary. | Split brain. | store
node: a | Application tier | 1 | 2 | Scaled up and checked. | Quota too low. | service
node: t | Traffic switch | 2 | 1 | DNS or global load balancer. | High TTL. | edge
edge: d | s
edge: d | a
edge: s | t
edge: a | t
```

## Incident: The drill that found a missing key

> **Incident:** A quarterly drill failed because the recovery region had no copy of the encryption key.

```console
$ kubectl -n shop-drill logs deploy/db-restore | tail -2
ERROR: could not decrypt backup: key arn:aws:kms:eu-west-1:111111111111:key/abc not found in region eu-central-1
(this is a simulated illustration, not a real incident)
```

The backups were replicated but the key was not. Because it was found in a drill, the fix cost an afternoon. The team added a multi region key, put key replication in the recovery checklist, and kept the drill on the calendar.

## Common mistakes

- No drill, or a drill only on paper
- High DNS time to live at the moment of failover
- Forgetting secrets, keys and images in the second region
- Automatic promotion of data stores with no safeguard
- Not updating the plan after a drill

```quiz
Q: What does a restore drill measure?
+ Real recovery time and data age against RTO and RPO
- Disk speed only :: Not the aim.
- Node count :: Not the aim.
- Log volume :: Not the aim.
> Compare results with the objectives.

Q: Which should usually be promoted first in a failover?
+ The data stores
- The dashboards :: Later.
- The marketing site :: Later.
- The CI runners :: Later.
> Everything depends on data.

Q: Why lower DNS TTL before an incident?
+ Caches hold old records for the TTL
- It encrypts traffic :: No.
- It speeds pods :: No.
- It removes health checks :: No.
> Low TTL lets traffic move quickly.

Q: What is a common missing dependency in a second region?
+ Encryption keys, secrets or images
- Extra labels :: Not likely.
- Comments :: No.
- Spaces :: No.
> Drills find these gaps early.
```

```cards
Restore drill :: A timed test that rebuilds a service from backups
Failover :: Moving service to a recovery region
Failback :: Returning to the original region
Split brain :: Two sides both believing they are primary
TTL :: How long DNS caches may keep a record
```
