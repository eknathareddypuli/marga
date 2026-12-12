---
title: Should your database run on Kubernetes
minutes: 12
summary: Weigh a managed database service against running a database on Kubernetes, and know the requirements that make the second choice safe.
---

Kubernetes was built for stateless services, but it can run databases well when the storage, the operator and the team are ready. The honest question is not whether it works, but whether it is the right choice for this database and this team.

## What you will learn

- The case for a managed service
- The case for running on Kubernetes
- What a database needs from the platform
- A decision checklist
- A sensible split in most organisations

## The case for managed

A managed database service such as RDS, Cloud SQL or Azure Database for PostgreSQL gives you backups, patching, failover and monitoring as a product, with a support contract. Your team spends no time on replication or storage corner cases. For a small team and a critical production database this is usually the right default. The costs are a higher unit price, limits on extensions and settings, and some lock in.

## The case for Kubernetes

Running a database in the cluster makes sense when you need control or consistency: many small databases per team or per tenant, the same tooling in every environment, a cloud agnostic or on premises platform, custom extensions, or cost pressure at scale. A good operator automates what a managed service does: bootstrapping, replicas, failover, backups and upgrades. Development and test databases are an easy and safe place to start.

## What the database needs

A database needs durable, fast storage with predictable latency, so choose a storage class on local or network SSD and test its performance with the database's own benchmark. It needs stable identity, which a StatefulSet and a headless Service provide. It needs resources that do not get taken away: set requests equal to limits so the pods get Guaranteed quality of service, and avoid noisy neighbours with dedicated node pools or taints. It needs a disruption budget so a node drain does not remove every replica, and spread across zones so a zone loss leaves a majority. It needs tested backups and a tested restore.

## The operator matters

Do not hand build a StatefulSet for a production database. An **operator** encodes the database specific logic: how to start a replica, how to promote one, how to take a consistent backup, how to roll an upgrade. Choose a mature one with active maintenance, a clear support story and good documentation. Read its failure modes before you adopt it.

## A decision checklist

Ask these questions. Who is on call for the database at 3 a.m., and do they know how to recover it? What are the RPO and RTO, and have you tested meeting them? Can the storage deliver the latency the workload needs? Is there a clear upgrade path for both the operator and the database? What does it cost in people, not just in cloud bills? If the answers are unclear, choose managed.

## A sensible split

Many organisations keep the main production databases managed, run most non production and small service databases on Kubernetes through an operator, and run caches and queues in the cluster with careful limits. Revisit the split yearly as the team and the tooling mature.

```diagram
title: Should your database run on Kubernetes
node: n | Need | 0 | 1 | Control, scale, consistency. | Chosen for fashion. | external
node: m | Managed service | 1 | 0 | Backups, patching, failover included. | Cost and limits. | service
node: k | Operator on Kubernetes | 1 | 2 | You operate it. | Unprepared team. | process
node: c | Checklist | 2 | 1 | On call, RPO, RTO, storage, upgrades. | Skipped. | observe
edge: n | m
edge: n | k
edge: m | c
edge: k | c
```

## Incident: A StatefulSet with no disruption budget

> **Incident:** A node pool upgrade drained all three database pods within minutes, and the primary was unavailable.

```console
$ kubectl get pdb -n data
No resources found in data namespace.
(this is a simulated illustration, not a real incident)
```

The database had no PodDisruptionBudget, so the drain removed replicas faster than they could be promoted and resynchronized. The team added a budget that allows one disruption, spread the pods across three zones, and made the upgrade runbook check replication health between nodes.

## Common mistakes

- Choosing Kubernetes for the database without a recovery plan
- Hand building a StatefulSet instead of using an operator
- Storage never benchmarked
- No disruption budget or zone spread
- Treating the operator as set and forget

```quiz
Q: When is a managed database usually the right default?
+ A small team running a critical production database
- Never :: It is often best.
- Only for caches :: No.
- Only on premises :: No.
> You buy operations as a product.

Q: What does an operator provide?
+ Automation for replicas, failover, backups and upgrades
- A faster CPU :: No.
- Free storage :: No.
- A new cloud :: No.
> It encodes database specific operations.

Q: Why set requests equal to limits for a database?
+ Guaranteed quality of service avoids resource takeaway
- It is cheaper :: Not the reason.
- It speeds queries :: Not directly.
- It disables limits :: No.
> Stable resources, stable latency.

Q: What protects replicas during a node drain?
+ A PodDisruptionBudget
- A bigger node :: No.
- A longer name :: No.
- A new label :: No.
> It limits voluntary disruptions.
```

```cards
Operator :: A controller that automates an application's operations
StatefulSet :: Workload with stable identity and storage
PodDisruptionBudget :: Limit on voluntary pod removal
Guaranteed QoS :: Requests equal limits for every container
Managed database :: A database run as a service by the cloud
```
