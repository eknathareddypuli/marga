---
title: Delivery and developer tooling
summary: Flux, Argo Workflows, Dagger, Tilt, Renovate, Harbor and Score at a glance.
module: delivery-tooling
---

## Tool roles

| Tool | Job |
|------|-----|
| Flux | Reconciles the cluster to Git or OCI |
| Argo Workflows | Multi step jobs as a graph of pods |
| Dagger | Pipelines as code, local and CI |
| Tilt and Skaffold | Fast inner development loop |
| Renovate | Dependency update pull requests |
| Harbor | Private registry, scanning, replication |
| Score and Kratix | Workload spec and self service services |

## Safe defaults

| Area | Rule |
|------|------|
| Flux order | dependsOn and wait for health |
| Workflows | Parallelism limit, requests and TTL |
| Update bot | Schedule, PR limit, release age |
| Registry | Immutable tags, robot accounts, proxy cache |
| Platform spec | Versioned, defaults in one pipeline |

## Handy commands

```bash
flux get kustomizations
```

```bash
flux reconcile kustomization apps --with-source
```

```bash
argo list -n batch
```

```bash
dagger call test --src=.
```

```bash
skaffold dev
```

```bash
tilt up
```

## Watch out for

- Applying custom resources before their CRDs exist
- A workflow fan out with no parallelism limit
- Secrets in image layers or pipeline logs
- Update bots on old repositories with no limits
- Pulling base images straight from a public registry

> **Warning:** Pause reconciliation before manual fixes, or the controller overwrites your change at the next interval.

> **Warning:** Never merge automatic dependency updates without reading the release notes, especially for major versions.

> **Warning:** A registry scan policy that blocks pulls can stop a production rollout. Test it on a staging project first.

> **Warning:** Tilt and Skaffold are for the inner loop. Do not point them at a production cluster.
