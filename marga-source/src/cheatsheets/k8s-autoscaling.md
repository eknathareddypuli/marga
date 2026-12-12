---
title: Kubernetes autoscaling and cost
summary: HPA, VPA, KEDA and Karpenter commands, the scaling formula and a right sizing routine.
module: k8s-autoscaling
---

## The three layers

| Layer | Tool | Changes |
|-------|------|---------|
| Pod count | HPA, KEDA | Replicas |
| Pod size | VPA | Requests |
| Nodes | Karpenter, Cluster Autoscaler | Node count and type |

## Rules to remember

| Fact | Detail |
|------|--------|
| Scheduler uses | Requests, never live usage |
| HPA utilization | Usage divided by the request |
| HPA formula | ceil(current replicas x current metric / target) |
| Default scale down window | Five minutes, highest recommendation wins |
| Memory | Set request equal to limit for stable pods |

## Commands

| Job | Command |
|-----|---------|
| Usage now | `kubectl top pod -n NS` |
| HPA state | `kubectl get hpa -n NS` |
| Why not scaling | `kubectl describe hpa NAME -n NS` |
| VPA advice | `kubectl get vpa NAME -o yaml` |
| KEDA objects | `kubectl get scaledobject -A` |
| Karpenter nodes | `kubectl get nodeclaim` |

## Karpenter objects

| Object | Purpose |
|--------|---------|
| NodePool | Which nodes may be created and how they are disrupted |
| EC2NodeClass | AWS image, subnets, security groups and role |
| do-not-disrupt | Annotation that protects a pod or node |

## Handy commands

```bash
kubectl top node
```

```bash
kubectl get nodepool
```

```bash
kubectl get events -A --field-selector reason=OOMKilling
```

## Autoscaling warnings

> **Warning:** Autoscalers work from requests, so wrong requests give wrong scaling and wrong cost. Fix requests first.

> **Warning:** Do not run the HPA and the VPA on the same CPU or memory metric for one workload. They fight each other.

> **Warning:** Scaling to zero adds a cold start. Check the startup time against what users will accept.

> **Warning:** Consolidation moves pods. Set disruption budgets and safe to evict rules before you turn it on.

## More commands

```bash
kubectl get hpa -A
```

```bash
kubectl top pods -A --sort-by=cpu
```

```bash
kubectl get nodepools
```
