---
title: VPA and right sizing requests
minutes: 12
summary: Use the Vertical Pod Autoscaler in recommendation mode to find honest requests, and know when to let it apply them.
---

Most clusters waste money because requests were guessed once and never revisited. The Vertical Pod Autoscaler watches real usage and recommends requests. Used well, it is a measuring tool first and an automation second.

## What you will learn

- What the VPA components do
- Update modes and which to use
- Reading a recommendation
- Combining VPA with an HPA safely
- A right sizing routine without any tool

## What the VPA is

The VPA is an add on, not part of core Kubernetes. A **recommender** studies usage history, an **updater** evicts pods whose requests are far from the recommendation, and an **admission plugin** sets the requests on new pods. You create a VerticalPodAutoscaler object that points at a workload and chooses a mode.

## Update modes

Mode **Off** only computes recommendations and applies nothing, which is the safe start. Mode **Initial** sets requests only when a pod is created. Mode **Recreate** or **Auto** also evicts running pods to apply new values, which restarts them. Newer releases add an in place option that resizes a running pod without a restart where the Kubernetes version supports it, so check the VPA release notes before you rely on it.

```yaml
apiVersion: autoscaling.k8s.io/v1
kind: VerticalPodAutoscaler
metadata:
  name: web-vpa
  namespace: shop
spec:
  targetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: web
  updatePolicy:
    updateMode: "Off"
  resourcePolicy:
    containerPolicies:
      - containerName: web
        minAllowed:
          cpu: 50m
          memory: 64Mi
        maxAllowed:
          cpu: "2"
          memory: 2Gi
```

## Reading a recommendation

The status lists a lower bound, a target, an uncertain upper bound and more. Use the **target** as the starting request, and look at the lower and upper bounds to see how stable the workload is. A wide gap means the usage varies a lot or there is little history. Wait at least a week, preferably across a traffic cycle, before trusting the numbers.

```console
$ kubectl get vpa web-vpa -n shop -o jsonpath='{.status.recommendation.containerRecommendations[0]}'
{"containerName":"web","lowerBound":{"cpu":"60m","memory":"150Mi"},"target":{"cpu":"110m","memory":"190Mi"},"uncertainBound":{"cpu":"400m","memory":"600Mi"},"upperBound":{"cpu":"300m","memory":"400Mi"}}
(this is a simulated illustration, not a real incident)
```

## VPA and HPA together

Do not let the VPA and the HPA act on the same metric. If the HPA scales on CPU utilization and the VPA changes the CPU request, each change moves the other's input, and the system oscillates. Common safe patterns are the VPA on memory with the HPA on CPU or a custom metric, or the VPA in Off mode as an advisor while the HPA runs the scaling.

## A right sizing routine

You can do this without any extra component. Once a month, list pods by the gap between requests and the 95th percentile of usage over four weeks, taken from your metrics system. Change the biggest gaps first. Keep memory headroom of 10 to 20 percent above peak. Make changes through the Git repository so they are reviewed, and watch for out of memory kills and CPU throttling after each change.

```promql
sum by (namespace, pod) (
  container_memory_working_set_bytes{container!=""}
) / sum by (namespace, pod) (
  kube_pod_container_resource_requests{resource="memory"}
)
```

## Things that bite

Evicting pods applies new requests, so a Recreate mode on a single replica service causes downtime. Set PodDisruptionBudgets and run at least two replicas. Java and similar runtimes size their heap from container memory, so a changed request can change behavior. Short lived jobs and sudden seasonal peaks may not show up in history, so keep a floor with `minAllowed`.

```diagram
title: VPA and right sizing requests
node: r | Recommender | 0 | 0 | Studies usage history. | Too little history. | observe
node: u | Updater | 0 | 2 | Evicts pods far from target. | Restarts a single replica. | process
node: a | Admission plugin | 1 | 1 | Sets requests on new pods. | Webhook failure. | security
node: p | Pods | 2 | 1 | Run with honest requests. | Peaks missed. | service
edge: r | u
edge: r | a
edge: a | p
```

## Incident: The recommendation that caused an outage

> **Incident:** A VPA in Auto mode lowered memory on a batch service just before the monthly peak, and pods were killed.

```console
$ kubectl get events -n shop --field-selector reason=OOMKilling | tail -2
LAST SEEN   TYPE      REASON       OBJECT          MESSAGE
3m          Warning   OOMKilling   pod/report-0    Memory cgroup out of memory: Killed process 4121 (java)
(this is a simulated illustration, not a real incident)
```

The history covered only the quiet weeks, so the monthly peak was not in the data. The team moved to Off mode as an advisor, set a minimum memory floor from the last peak, and reviewed recommendations before each change.

## Common mistakes

- Running Auto mode with one replica
- VPA and HPA both acting on CPU
- Trusting a recommendation with a few hours of history
- No minimum floor for periodic peaks
- Forgetting that a changed request changes JVM heap behavior

```quiz
Q: Which VPA mode only computes recommendations?
+ Off
- Auto :: It applies changes.
- Recreate :: It evicts pods.
- Initial :: It sets requests on new pods.
> Start in Off mode.

Q: Why avoid VPA and HPA on the same metric?
+ Each change moves the other's input and causes oscillation
- It costs more :: Not the reason.
- It is not allowed by the API :: It is allowed, just unsafe.
- The VPA stops working :: Not exactly.
> Give each a different job.

Q: Which VPA value is a good starting request?
+ The target
- The lower bound :: May be too low.
- The upper bound :: May be wasteful.
- Zero :: No.
> Check the bounds for stability.

Q: What does the VPA updater do?
+ Evicts pods whose requests differ from the recommendation
- Scales nodes :: Not its job.
- Writes logs :: Not its job.
- Creates Services :: Not its job.
> New pods get new requests.
```

```cards
VPA :: Recommends and can apply pod resource requests
Recommender :: Computes target requests from history
Updater :: Evicts pods to apply new requests
minAllowed :: A floor for recommendations
Right sizing :: Setting requests from measured usage
```
