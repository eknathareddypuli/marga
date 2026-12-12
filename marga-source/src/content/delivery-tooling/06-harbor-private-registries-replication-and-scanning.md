---
title: Harbor: private registries, replication and scanning
minutes: 12
summary: Run a private container registry with Harbor: projects and robot accounts, vulnerability scanning, replication, retention and a proxy cache for public images.
---

A registry stores the images your cluster runs. If it is down, slow or rate limited, you cannot start pods. Harbor is an open source registry that adds access control, scanning and replication.

## What you will learn

- Projects, users and robot accounts
- Scanning and policy to block risky pulls
- Tag immutability and retention
- Replication between registries
- Proxy cache and availability

## Projects and access

A **project** groups repositories and has its own members and policies. Humans use their identity provider. Pipelines and clusters use **robot accounts** with narrow, expiring permissions, such as pull only on one project.

## Scanning

Harbor can scan images on push with Trivy and show the results. A project policy can **block pulling** images with vulnerabilities above a severity, with an allow list for accepted risks. Treat that as a safety net. Use it with scanning in CI so developers hear about problems early.

## Keep tags honest

**Tag immutability** stops a tag from being overwritten, so a production tag always means the same image. **Retention rules** delete old tags by count or age so storage does not grow without limit. Never retain only by age on a tag that production still uses.

## Replication

Replication copies images to another Harbor or registry, on push or on a schedule, so a second site or region can start workloads when the first is unavailable.

## Proxy cache

A **proxy cache** project pulls from a public registry on demand and stores the layers. Clusters pull from Harbor, which avoids public rate limits and outages and lets you scan what you run.

```diagram
title: Harbor between builds and clusters
node: ci | CI pipeline | 0 | 1 | Pushes images. | Leaked credential. | process
node: har | Harbor project | 1 | 1 | Scans and stores. | Disk fills. | store
node: rep | Replica registry | 2 | 0 | Second site. | Stale copy. | store
node: kub | Cluster nodes | 2 | 2 | Pull images. | Pull denied by policy. | service
edge: ci | har
edge: har | rep
edge: har | kub
```

## Incident: New pods could not pull during peak traffic

> **Incident:** A public registry rate limit blocked image pulls during a scale up.

```console
$ kubectl get pods -n shop | grep -c ImagePullBackOff
38
$ kubectl describe pod shop-web-7d | grep -i "toomanyrequests"
Failed to pull image: toomanyrequests: rate limit exceeded
(this is a simulated illustration, not a real incident)
```

A cluster pulled base images straight from a public registry. During a traffic peak the autoscaler added forty nodes, all pulling the same images, and the registry rate limited the cluster. New pods stayed in ImagePullBackOff while traffic grew. After the incident the team set up a Harbor proxy cache, pointed nodes at it, mirrored the critical images and watched cache hit rate and disk use.

## Common mistakes

- Pulling base images straight from a public registry in production
- Using broad robot accounts with no expiry
- Retaining by age alone on tags that production uses
- Running a registry with no disk or backup alerting

```quiz
Q: What does a robot account give a pipeline?
+ Narrow, expiring registry access
- Cluster admin :: No.
- A user password :: No.
- A node :: No.
> Robot accounts limit what automation can do.

Q: What does tag immutability do?
+ Stops a tag being overwritten
- Deletes old images :: No.
- Scans images :: No.
- Encrypts layers :: No.
> A tag keeps meaning the same image.

Q: What is a proxy cache for?
+ Pulling public images through your own registry
- Building images :: No.
- Running pods :: No.
- Storing secrets :: No.
> It avoids rate limits and outages and lets you scan.

Q: Why replicate images?
+ A second site can start workloads when the first is down
- To change tags :: No.
- To hide images :: No.
- To avoid scanning :: No.
> Replication improves availability.
```

```cards
Project :: A group of repositories with its own policy
Robot account :: Automation identity with narrow permissions
Proxy cache :: Pull through cache for a public registry
Retention rule :: Deletes old tags by count or age
```
