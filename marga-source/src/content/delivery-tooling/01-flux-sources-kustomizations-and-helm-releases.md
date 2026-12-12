---
title: Flux: sources, Kustomizations and Helm releases
minutes: 13
summary: Run Git-driven delivery with Flux: sources that fetch, Kustomizations and HelmReleases that apply, dependencies, and how to read and fix a stuck reconcile.
---

Flux is a set of controllers that keep a cluster in line with what is stored in Git or an OCI registry. You describe the source and what to apply, and Flux repeats the work on a schedule.

## What you will learn

- Sources: GitRepository, OCIRepository and HelmRepository
- Kustomization and HelmRelease
- Ordering with dependsOn and health checks
- Pruning, drift and suspend
- Reading status and fixing a stuck reconcile

## Sources and what they apply

A **GitRepository** or **OCIRepository** tells Flux where to fetch configuration and how often. A **Kustomization** says which path to apply and whether to remove resources that disappear from Git, called pruning. A **HelmRelease** installs a chart with values and upgrades it when the chart or values change.

```yaml
apiVersion: kustomize.toolkit.fluxcd.io/v1
kind: Kustomization
metadata: { name: apps, namespace: flux-system }
spec:
  interval: 10m
  path: ./apps/production
  prune: true
  sourceRef: { kind: GitRepository, name: platform }
  dependsOn: [{ name: infrastructure }]
  wait: true
```

## Order and health

Apps often need things to exist first: CRDs, namespaces, ingress. Use `dependsOn` so the apps Kustomization waits for the infrastructure one, and `wait: true` or health checks so it only becomes ready when its workloads are healthy.

## Drift and pruning

Flux re-applies the desired state, so manual changes in the cluster are reverted on the next run. With `prune: true`, deleting a file in Git deletes the object, so review deletions carefully. Use `flux suspend` to pause a Kustomization during an incident and `flux resume` afterwards.

## Reading status

```bash
flux get kustomizations
flux get helmreleases -A
flux reconcile kustomization apps --with-source
kubectl -n flux-system describe kustomization apps
```

Start with the Ready condition and the last error in events. Most failures are a missing dependency, an invalid manifest or a failed health check.

```diagram
title: Flux reconcile loop
node: git | Git or OCI source | 0 | 1 | Desired state. | Bad merge spreads. | store
node: src | Source controller | 1 | 1 | Fetches artifacts. | Auth failure. | process
node: kus | Kustomize and Helm | 2 | 1 | Applies changes. | Missing CRD fails. | process
node: cl | Cluster | 3 | 1 | Live resources. | Drift reverted. | service
edge: git | src
edge: src | kus
edge: kus | cl
```

## Incident: Apps blocked behind missing CRDs

> **Incident:** Releases stopped applying because a dependency was not ready.

```console
$ flux get kustomizations
NAME REVISION SUSPENDED READY MESSAGE
apps main@sha1:9f2c False False no matches for kind "ServiceMonitor"
infra main@sha1:9f2c False True Applied revision
(this is a simulated illustration, not a real incident)
```

A Kustomization for applications applied custom resources before the controller that defined their CRDs was installed. The apply failed on every interval, and later changes to the same path never rolled out. Engineers saw a Ready false condition with a no matches for kind error. They split infrastructure and apps into two Kustomizations, added dependsOn, and enabled wait so apps only ran when the controllers were healthy.

## Common mistakes

- Applying custom resources before their CRDs exist
- Turning on prune without reviewing deletions
- Editing resources by hand and expecting them to stay
- Using one huge Kustomization for the whole cluster

```quiz
Q: What does a Kustomization do in Flux?
+ Applies a path from a source and can prune removed objects
- Builds images :: No.
- Stores secrets :: No.
- Creates nodes :: No.
> It reconciles a path to the cluster.

Q: What does dependsOn give you?
+ Ordering so one Kustomization waits for another
- Faster pulls :: No.
- Encrypted secrets :: No.
- Image scanning :: No.
> It makes apps wait for their prerequisites.

Q: What happens to manual edits in the cluster?
+ Flux reverts them on the next reconcile
- They are kept forever :: No.
- They move to Git :: No.
- They stop Flux :: No.
> Flux restores the desired state.

Q: What do you check first on a failure?
+ The Ready condition and events
- The image size :: No.
- The node count :: No.
- The DNS TTL :: No.
> They state the real error.
```

```cards
GitRepository :: A source that fetches from Git
Kustomization :: Applies a path from a source
HelmRelease :: Installs and upgrades a Helm chart
Prune :: Deletes objects removed from Git
```
