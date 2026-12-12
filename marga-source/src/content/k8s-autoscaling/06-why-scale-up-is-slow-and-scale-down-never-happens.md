---
title: Why scale up is slow and scale down never happens
minutes: 13
summary: Diagnose slow capacity and stuck nodes: pending pods, pod disruption budgets, local storage, spread rules, overprovisioning and scale down blockers.
---

Autoscaling demos look instant. Real clusters add a node in minutes and then refuse to remove it for days. Both problems have specific causes you can read from events and annotations, and most are fixed in the workload, not the autoscaler.

## What you will learn

- The delay between a pending pod and a ready node
- Overprovisioning with low priority placeholder pods
- What blocks a node from being removed
- Disruption budgets and local storage
- Reading autoscaler events

## The scale up path has real delays

When a pod cannot be scheduled it goes `Pending`. The node autoscaler sees it, picks capacity, asks the cloud for an instance, waits for it to boot, join the cluster and pass readiness, and then the scheduler places the pod. Image pull time comes on top. Several minutes is normal, and a large image on a cold node can add more.

You shorten this by making images smaller, pre-pulling common images, and keeping spare capacity ready, not by tuning the autoscaler alone.

## Spare capacity on purpose

A common trick is overprovisioning: run a few low priority "placeholder" pods that reserve space. Real pods have higher priority, so when they arrive they evict a placeholder and start at once. The evicted placeholder goes `Pending` and triggers the node scale up in the background.

```yaml
apiVersion: scheduling.k8s.io/v1
kind: PriorityClass
metadata:
  name: overprovision
value: -10
globalDefault: false
description: "Placeholder pods that real workloads can evict"
```

The cost is the capacity you reserve, so size it to the burst you actually see, not a guess.

## What blocks scale down

A node is removed only if its pods can be moved elsewhere. These are the usual blockers:

- A **PodDisruptionBudget** that allows zero disruptions, for example `minAvailable` equal to the replica count.
- Pods using **local storage** such as `emptyDir` or a local volume.
- Pods without a controller, which nobody would recreate.
- A pod annotated `cluster-autoscaler.kubernetes.io/safe-to-evict: "false"`, or for Karpenter `karpenter.sh/do-not-disrupt: "true"`.
- Anti-affinity or topology spread rules that no other node can satisfy.

One such pod keeps a mostly empty node alive. Look for it before you blame the autoscaler.

## Read the events

The autoscaler states why it did or did not act.

```console
$ kubectl get events -A --field-selector reason=NotTriggerScaleUp
$ kubectl -n kube-system logs deploy/cluster-autoscaler | grep -i "scale-down"
```

A typical line says a node is not removable because a named pod has a disruption budget, or because it has local storage. Fixing that pod is usually a one line change.

```diagram
title: Why scale up is slow and scale down never happens
node: p | Pending pod | 0 | 0 | Triggers scale up. | Slow boot. | service
node: n | New node | 1 | 0 | Joins and starts pods. | Image pull delay. | store
node: b | Blocker pod | 1 | 1 | Keeps a node alive. | No budget room. | security
node: s | Scale down | 2 | 1 | Drains and removes. | Never happens. | service
edge: p | n
edge: n | b
edge: b | s
```

## Incident: The empty node that cost a fortune

> **Incident:** A nightly job left a half empty node running for a month.

```console
$ kubectl -n kube-system logs deploy/cluster-autoscaler | tail -1
node ip-10-0-4-17 cannot be removed: pod batch/report-7d9 has local storage
(this is a simulated illustration, not a real incident)
(this is a simulated illustration, not a real incident)
```

One reporting pod used an emptyDir and the autoscaler would not move it. Marking the volume as safe to evict, or moving the scratch data to ephemeral storage that the autoscaler tolerates, let the node leave. Savings showed up the next day.

## Common mistakes

- Assuming a slow scale up is an autoscaler bug when the image takes three minutes to pull.
- Setting a disruption budget with zero allowed disruptions on every deployment.
- Using emptyDir for large scratch data on pods that need to be movable.
- Reserving far more placeholder capacity than the peak needs.
- Blaming the autoscaler without reading its events.

```quiz
Q: A pod is Pending and a new node takes several minutes to serve it. Which change shortens that most reliably?
+ Keep low priority placeholder capacity and use smaller or pre-pulled images
- Increase the autoscaler log level :: Logging does not change how long boot and pulls take.
- Raise the replica count of the autoscaler :: It is not a throughput problem, the delay is boot and image pull.
- Disable the scheduler :: Nothing could be placed without it, so that would make things much worse.
> The delay is cloud boot plus image pull, so you hide it with spare capacity and reduce it with smaller images.

Q: A mostly empty node is never removed. What is the best first place to look?
+ The autoscaler events and logs for the reason the node is not removable
- The node instance type :: The type does not decide whether it can be drained.
- The cloud billing page :: Billing shows the cost, not the cause.
- The cluster DNS settings :: DNS is unrelated to whether pods can move.
> The autoscaler names the pod or rule that blocks removal.

Q: Which of these can block a node from being drained?
+ A pod with a disruption budget that allows no disruptions
- A pod with a readiness probe :: Readiness probes do not prevent eviction.
- A pod with more than one container :: Multi container pods can be evicted normally.
- A pod with a resource request :: Requests are normal and do not block eviction.
> A budget with no room means the eviction is refused, and the node stays.

Q: Why do placeholder pods use a low priority class?
+ Real pods can preempt them instantly and take their space
- So they use less memory :: Priority does not change memory use.
- So they are hidden from the scheduler :: They are fully visible. They just rank lower.
- So they never restart :: Placeholders are evicted by design, so they do restart or go pending.
> Preemption turns reserved space into immediately usable capacity.
```

```cards
What does a Pending pod trigger? :: A scale up decision by the node autoscaler
Name two scale down blockers :: Zero allowed disruptions, local storage, no controller, do not evict annotations
What is overprovisioning? :: Running low priority placeholder pods so real pods start without waiting for a node
Where do you read why a node stayed? :: Autoscaler events and logs
```
