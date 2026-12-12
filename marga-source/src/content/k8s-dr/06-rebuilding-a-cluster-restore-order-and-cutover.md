---
title: Rebuilding a cluster: restore order and cutover
minutes: 13
summary: Plan the order of a full rebuild: storage and CRDs first, then namespaces, secrets, workloads and DNS, with a written cutover and a rollback.
---

Backups answer whether the data exists. A rebuild answers whether the service comes back, and that depends on order. Restoring workloads before the storage classes or the custom resource definitions they use produces a pile of errors that look like data loss.

## What you will learn

- A restore order that works
- Custom resources and their definitions
- Secrets and external dependencies
- DNS and traffic cutover
- A rollback plan and a stop rule

## Order matters

Write the order down and rehearse it. A workable order for most clusters is:

1. Cluster, nodes and networking, built from code.
2. Storage classes, CSI drivers and snapshot classes.
3. Custom resource definitions and the controllers that own them.
4. Namespaces, quotas and RBAC.
5. Secrets and config, from the external secret store.
6. Stateful data from backup, then stateless workloads.
7. Ingress, certificates and DNS.

A restore tool applies resources in a priority order, but it cannot know that your controller must exist before its custom resources are useful.

## Custom resources need their definition

A backup that contains a `Certificate` object is useless in a new cluster until the cert manager definitions are installed. Velero restores resources in a built in priority order and puts definitions first, but it will not install your operator. Install operators from your normal deployment source, then restore their data.

Check that every API a backed up object uses exists in the target cluster. A new cluster on a newer Kubernetes version may have removed old API versions, so restoring a saved `v1beta1` object can fail.

## Secrets and outside dependencies

Do not make the backup the only copy of your secrets. If secrets come from an external store, point the new cluster at that store and verify access from the new cluster identity. Other things live outside the cluster too: DNS zones, object storage buckets, image registries, identity provider settings and certificates. List them. The ones you forgot are the ones that stop the cutover.

## Cutover and rollback

Lower the DNS TTL well before a planned move, since resolvers hold the old value for its full length. Restore, test through a temporary hostname, then switch traffic in steps, for example ten percent then all. Write the rollback in the same document: what you switch back, who decides, and the point after which you cannot go back, for instance when new writes have reached the new database.

Add a **stop rule** such as "if the error rate is above two percent for five minutes we roll back". A rule decided in advance beats a debate at two in the morning.

```diagram
title: Rebuilding a cluster: restore order and cutover
node: i | Infrastructure code | 0 | 0 | Rebuilds nodes. | Drift. | service
node: c | CRDs and operators | 1 | 0 | Define custom kinds. | Missing first. | security
node: d | Data and workloads | 2 | 0 | Restore from backup. | Wrong order. | store
node: t | DNS cutover | 3 | 0 | Moves traffic. | Slow TTL. | service
edge: i | c
edge: c | d
edge: d | t
```

## Incident: The restore that errored for an hour

> **Incident:** A full restore into a new cluster printed hundreds of errors on custom resources.

```console
$ velero restore describe full-1 --details | grep -c "no matches for kind"
212
(this is a simulated illustration, not a real incident)
(this is a simulated illustration, not a real incident)
```

The operators that define those kinds had not been installed in the new cluster. After installing them from the normal deployment source, a second restore with the existing resource policy of "none" filled in the missing objects without overwriting the rest.

## Common mistakes

- Restoring workloads before storage classes and definitions exist.
- Treating the backup as the only copy of secrets.
- Forgetting resources outside the cluster such as DNS and buckets.
- Leaving the DNS TTL high on the day of the cutover.
- Having no written stop rule or rollback point.

```quiz
Q: Why install operators before restoring their custom resources?
+ The definitions and controllers must exist for the saved objects to be accepted and acted on
- Operators encrypt backups :: Encryption is not their role in a restore.
- Custom resources cannot be backed up :: They can be backed up. They just need the definitions in the target.
- The cloud provider requires it :: No provider rule is involved. It is how the API works.
> Without the definition the API server rejects the object, so order decides success.

Q: A restored object uses an old API version and fails in the new cluster. What is the likely cause?
+ The new Kubernetes version no longer serves that API version
- The backup is corrupted :: Corruption would affect many things in different ways, not one version.
- The storage bucket is full :: A full bucket affects writing backups, not reading API versions.
- The restore ran too fast :: Speed does not remove an API version.
> Removed API versions need migration before or during restore.

Q: Why lower the DNS TTL before a planned cutover?
+ Resolvers cache the old answer for the full TTL, so a low value makes the switch take effect quickly
- It encrypts DNS traffic :: TTL controls caching time, not encryption.
- It makes the new cluster faster :: TTL does not affect cluster speed.
- It blocks old clients :: Clients are not blocked, they just stop using the cached answer sooner.
> Lowering it ahead of time is what makes the move quick and reversible.

Q: What is a stop rule?
+ A condition agreed in advance that triggers rollback, such as an error rate over a limit for a set time
- A rule that stops backups :: It governs the cutover, not backup jobs.
- A policy that forbids restores :: It is a decision aid during a restore, not a ban.
- A tool that deletes the old cluster :: Deletion would remove your rollback option.
> A pre agreed rule avoids debate under stress.
```

```cards
Name the first layers of a restore order :: Cluster and networking, storage classes, CRDs and operators, namespaces and RBAC
Where should secrets live for a rebuild? :: In an external secret store the new cluster can reach
Why lower TTL early? :: Because resolvers keep the old value until the TTL ends
What goes in a rollback plan? :: What to switch back, who decides, and the point of no return
```
