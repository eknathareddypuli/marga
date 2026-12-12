---
title: Operators and CloudNativePG clusters
minutes: 14
summary: Run PostgreSQL on Kubernetes with an operator, using CloudNativePG as the worked example for clusters, services, users and monitoring.
---

An operator turns a short description of a database into running pods, volumes, services and configuration, and keeps them in that state. CloudNativePG is an open source operator for PostgreSQL that does not use a StatefulSet, and manages pods and volumes directly.

## What you will learn

- The custom resources an operator adds
- A three instance PostgreSQL cluster
- Services for read write and read only traffic
- Users, secrets and configuration
- Watching a cluster's health

## What an operator adds

An operator installs custom resource definitions and a controller. You create an object of a new kind, here a **Cluster**, and the controller reconciles the world to match: creates the primary, creates replicas from it, creates services and secrets, and replaces a failed member. You manage the database the same way as any other Kubernetes resource, with manifests in Git and review.

## A cluster

This manifest asks for three PostgreSQL instances, one primary and two replicas, each with its own volume, on a dedicated storage class.

```yaml
apiVersion: postgresql.cnpg.io/v1
kind: Cluster
metadata:
  name: shop-db
  namespace: data
spec:
  instances: 3
  storage:
    size: 50Gi
    storageClass: fast-ssd
  postgresql:
    parameters:
      max_connections: "200"
      shared_buffers: 1GB
  resources:
    requests:
      cpu: "2"
      memory: 4Gi
    limits:
      cpu: "2"
      memory: 4Gi
  affinity:
    enablePodAntiAffinity: true
    topologyKey: topology.kubernetes.io/zone
  bootstrap:
    initdb:
      database: shop
      owner: shop
```

The operator picks a default PostgreSQL image. In production pin the image or the major version yourself, so an operator upgrade does not change your database version silently.

## Services and access

The operator creates services with predictable names. One service always points at the **primary** for reads and writes, another points at the replicas for read only traffic, and another can target any instance. Applications should use the read write service for writes, and use the read only service for reports and heavy reads, with the understanding that replicas lag a little.

The operator creates a secret holding the application user's credentials. Mount it into the application or sync it from your secret manager. Do not copy the password into a manifest.

```console
$ kubectl get svc -n data
NAME         TYPE        CLUSTER-IP     PORT(S)    AGE
shop-db-rw   ClusterIP   10.96.12.40    5432/TCP   3d
shop-db-ro   ClusterIP   10.96.31.7     5432/TCP   3d
shop-db-r    ClusterIP   10.96.88.19    5432/TCP   3d
(this is a simulated illustration, not a real incident)
```

## Configuration and users

Server settings live in the cluster manifest so they are reviewed and applied consistently. Roles can be declared in the manifest, and the operator creates and updates them. Network access is controlled by Kubernetes network policy and by the host based rules the operator generates, and TLS between clients and the server is enabled by default with certificates the operator manages.

## Monitoring

The operator exposes Prometheus metrics for each instance, including replication state, connections and backup status. Alert on a missing primary, replication lag, disk usage above 80 percent, a failing backup, and the age of the last successful archive. Look at the operator's own events when something is wrong, since it explains what it tried.

## Operator care

The operator itself is software you must upgrade. Read the release notes before each upgrade, upgrade on a test cluster first, and keep the operator version within the support window of your Kubernetes version. Back up the custom resources as well as the data.

```diagram
title: Operators and CloudNativePG clusters
node: c | Cluster resource | 0 | 1 | Desired state in Git. | Edited by hand. | process
node: o | Operator | 1 | 1 | Reconciles pods and volumes. | Outdated version. | service
node: p | Primary | 2 | 0 | Accepts writes. | Single zone. | store
node: r | Replicas | 2 | 2 | Stream changes from the primary. | Lag. | store
edge: c | o
edge: o | p
edge: o | r
edge: p | r
```

## Incident: The unpinned database image

> **Incident:** An operator upgrade moved a cluster to a new PostgreSQL minor image and a query plan regressed.

```console
$ kubectl get cluster shop-db -n data -o jsonpath='{.status.image}'
ghcr.io/cloudnative-pg/postgresql:17.4
(this is a simulated illustration, not a real incident)
```

The manifest did not set an image, so the default changed with the operator. The team pinned the image by tag and digest, tested minor updates on a replica cluster first, and added the version to the dashboard.

## Common mistakes

- Leaving the image to the operator default
- Using the read write service for heavy reporting
- Copying credentials into manifests
- Replicas in the same zone as the primary
- No alert on the operator or on backups

```quiz
Q: What does an operator reconcile?
+ A custom resource into running database pods and volumes
- Only DNS :: No.
- Only logs :: No.
- Only images :: No.
> It keeps the world matching the manifest.

Q: Which service should applications use for writes?
+ The read write service pointing at the primary
- The read only service :: Replicas cannot write.
- Any pod directly :: Not stable.
- The node IP :: Not stable.
> The operator moves it on failover.

Q: Why pin the PostgreSQL image?
+ So an operator upgrade does not change the database version silently
- To make pods smaller :: No.
- To avoid TLS :: No.
- To skip backups :: No.
> Control upgrades yourself.

Q: Why spread instances across zones?
+ A zone loss leaves a majority and a promotable replica
- It lowers CPU :: No.
- It encrypts disks :: No.
- It speeds writes :: No.
> Use anti affinity on the zone key.
```

```cards
Cluster :: The custom resource describing a PostgreSQL cluster
rw service :: Service that points at the primary
ro service :: Service that points at replicas
Anti affinity :: Scheduling rule that spreads pods apart
Reconcile :: Make actual state match desired state
```
