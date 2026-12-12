---
title: Recovery objectives and what to protect
minutes: 12
summary: List what the business needs back, in what order and how fast, then turn that into recovery point and recovery time objectives and a backup plan.
---

Backups exist to make recovery possible, so start from recovery, not from tools. The questions are what must come back, how quickly and how much data loss the business can accept.

## What you will learn

- What to protect and in what order
- RPO and RTO
- Dependencies and rebuild order
- Application consistent versus crash consistent
- Writing the plan down

## Make an inventory

List the systems, their data and the people who own them. Group them into tiers by business impact, for example payments and identity first, internal tools last. A tier decides how often you back up, how many copies you keep and how soon you test.

## RPO and RTO

The **recovery point objective** is how much recent data you can afford to lose, measured in time. The **recovery time objective** is how long the service can be down. An RPO of fifteen minutes needs far more than a nightly job. Ask the owners, write the numbers down, and price them, since tighter objectives cost more.

## Dependencies set the order

A restored application is useless without its identity provider, DNS, certificates, secrets, network and database. Draw the dependency order and restore in that order. Identity and DNS usually come first, because everything else needs them to start.

```text
identity -> DNS and network -> secrets and keys -> databases -> applications -> clients
```

## Consistent copies

A **crash consistent** copy looks like a machine that lost power: files exist but a database may need recovery. An **application consistent** copy is taken after the application flushes its state, using a database dump, a log based backup or a quiesce hook. For databases, prefer a method with log shipping so you can restore to a point in time.

## Write the plan and keep it elsewhere

A recovery plan must be readable when your systems are down. Keep a copy offline or in a separate system, with owners, phone numbers, steps and the location of keys. A plan stored only in the wiki you are trying to recover is no plan.

```diagram
title: Recovery objectives and what to protect
node: i | Inventory | 0 | 0 | Tiers set. | Unknown. | store
node: o | RPO and RTO | 1 | 0 | Agreed. | Assumed. | security
node: d | Dependencies | 2 | 0 | Ordered. | Surprises. | service
node: p | Plan | 3 | 0 | Kept offline. | Lost with the wiki. | store
edge: i | o
edge: o | d
edge: d | p
```

## Incident: The restore nobody could start

> **Incident:** A team restored a database but the application would not log in.

```console
$ restore-status
database: restored in 41m
identity: not restored (no backup configured)
app login: FAILED
(this is a simulated illustration, not a real incident)
(this is a simulated illustration, not a real incident)
```

The identity provider had no backup because it was seen as someone else system. The team rebuilt it by hand, which took most of a day. The plan now lists identity and DNS first, with owners and tested restores.

## Common mistakes

- Choosing tools before setting recovery objectives.
- Treating every system as equally important.
- Forgetting identity, DNS and secrets.
- Relying on crash consistent copies of busy databases.
- Storing the recovery plan only in a system that may be down.

```quiz
Q: What does RPO measure?
+ How much recent data you can afford to lose, as a span of time
- How long the service may be down :: That describes RTO, the downtime objective.
- How many copies you keep :: Copies are a plan detail, not RPO.
- The size of the backup :: Size is not an objective.
> RPO is about data loss; RTO is about downtime.

Q: Why restore identity and DNS first?
+ Almost everything else needs them in order to start
- They are the smallest systems :: Size is not the reason.
- They are never attacked :: They are common targets.
- Applications do not need them :: Most applications depend on them.
> A dependency map sets the order.

Q: What is an application consistent backup?
+ A copy taken after the application flushes its state, so it needs no recovery
- A copy of the server screen :: That is not a backup.
- A copy with no data :: It would be useless.
- A copy made once a year :: Frequency is not what makes it consistent.
> Databases and similar systems need a consistent method.

Q: Where should the recovery plan be kept?
+ Somewhere that is still reachable when your main systems are down
- Only in the main wiki :: It may be unavailable in the incident.
- Only in someone memory :: People are not always available.
- Nowhere, to keep it secret :: Then no one can follow it.
> Plans must survive the failure they describe.
```

```cards
RPO? :: Maximum acceptable data loss in time
RTO? :: Maximum acceptable downtime
Restore first? :: Identity, DNS and network
Why tiers? :: To match cost and effort to business impact
```
