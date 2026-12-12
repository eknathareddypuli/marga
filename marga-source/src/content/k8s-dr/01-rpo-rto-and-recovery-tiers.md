---
title: RPO, RTO and recovery tiers
minutes: 11
summary: Define how much data you can lose and how long you can be down, and match each system to a recovery strategy and its cost.
---

Backups are not the goal, recovery is. Before choosing tools, decide what recovery has to achieve for each system, in numbers the business agrees to, and then buy only as much protection as those numbers need.

## What you will learn

- RPO and RTO and how to set them
- The four common recovery strategies
- Failure scopes: a pod, a node, a zone, a region, an account
- What a cluster restore actually has to bring back
- Writing a one page recovery plan

## RPO and RTO

The **recovery point objective** is how much data you can afford to lose, measured as time. An RPO of 15 minutes means the newest data you restore may be 15 minutes old. The **recovery time objective** is how long the service may be down before it must be working again. Both are set per service by the owner of the business impact, not by the platform team, and both cost more as they approach zero.

## Four strategies

Backup and restore keeps copies elsewhere and rebuilds on demand, so it is the cheapest and the slowest, with an RTO of hours. Pilot light keeps the data replicated and the core services defined but switched off, so it recovers in tens of minutes. Warm standby keeps a scaled down copy of the full stack running, recovering in minutes. Active active runs the service in two places at once, with an RTO near zero and the highest cost and complexity. Most internal tools belong in the first tier and only a few revenue paths need the last.

## Failure scopes

Plan for different sizes of failure. A pod or node failure is handled by Kubernetes itself. A zone failure is handled by spreading replicas and volumes across zones. A region failure needs a second region and data replication. An account or credential compromise, or a deleted cluster, needs backups that live in a separate account with separate credentials. Ransomware and mistakes are why a copy in the same account is not a backup.

## What a Kubernetes recovery needs

A cluster is more than its objects. You need the **manifests** and custom resources, ideally in Git so they can be reapplied. You need the **persistent data** in volumes and databases. You need the **secrets and keys**, including the keys that decrypt your secrets. You need the **infrastructure definitions**, such as Terraform for networks, load balancers and the cluster itself, and **DNS** to move traffic. List each of these for every tier and say where its copy lives.

## Writing the plan

A recovery plan fits on one page. It states the service, the RPO and RTO, the failure scopes covered, where the backups are, who can start recovery, the ordered steps with expected times, how to check success, and when it was last tested. A plan that was never tested is a hope, so the test date is the most important line.

```console
$ cat dr/checkout.txt
service: checkout
rpo: 5 minutes
rto: 30 minutes
strategy: warm standby in a second region
last full test: 2026-09-14
(this is a simulated illustration, not a real incident)
```

## Cost of nines

Each step down in RPO and RTO multiplies cost. Cross region replication adds data transfer charges, standby capacity adds compute, and two regions double the operational work. Ask the owner what an hour of downtime costs, and compare it with the yearly price of each tier. Often a four hour RTO is a perfectly good answer.

```diagram
title: RPO, RTO and recovery tiers
node: s | Service owner | 0 | 1 | Sets RPO and RTO. | Numbers never agreed. | external
node: t | Strategy tier | 1 | 1 | Backup, pilot light, warm, active. | Over or under bought. | process
node: b | Copies | 2 | 0 | Manifests, data, keys, infrastructure code. | Same account. | store
node: d | Tested plan | 2 | 2 | Steps, owners, last test date. | Untested. | observe
edge: s | t
edge: t | b
edge: t | d
```

## Incident: The backups that lived in the deleted account

> **Incident:** An engineer deleted a cloud project, and the backups stored in the same project were gone too.

```console
$ gsutil ls gs://prod-shop-backups
BucketNotFoundException: 404 gs://prod-shop-backups bucket does not exist.
(this is a simulated illustration, not a real incident)
```

The copies had the same blast radius as the data. The team moved backups to a separate account with write only access from production and object lock, and added a quarterly restore into a clean account.

## Common mistakes

- Setting RPO and RTO without the business owner
- Keeping backups in the same account and region
- Backing up data but not the keys to read it
- Never testing a restore
- Buying active active for every service

```quiz
Q: What does RPO measure?
+ How much data loss is acceptable, as time
- How long recovery takes :: That is RTO.
- The backup size :: No.
- The number of regions :: No.
> It sets the backup or replication interval.

Q: Which strategy has the lowest cost and slowest recovery?
+ Backup and restore
- Active active :: Highest cost.
- Warm standby :: Faster and costlier.
- Pilot light :: Faster than backup and restore.
> Choose by the owner's numbers.

Q: Why keep backups in a separate account?
+ A mistake or compromise cannot delete data and copies together
- It is faster :: Not the reason.
- It is cheaper :: Not the reason.
- It avoids encryption :: No.
> Blast radius matters.

Q: What is the most important line in a recovery plan?
+ The date of the last successful test
- The logo :: No.
- The author :: No.
- The font :: No.
> Untested plans fail.
```

```cards
RPO :: Maximum acceptable data loss, as time
RTO :: Maximum acceptable downtime
Pilot light :: Data replicated, services defined but off
Warm standby :: A scaled down full copy kept running
Blast radius :: What a single failure or mistake can affect
```
