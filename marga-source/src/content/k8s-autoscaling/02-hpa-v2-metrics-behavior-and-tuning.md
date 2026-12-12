---
title: HPA v2: metrics, behavior and tuning
minutes: 14
summary: Configure the Horizontal Pod Autoscaler with resource and custom metrics, and tune scale up and scale down behavior to avoid flapping.
---

The Horizontal Pod Autoscaler adds and removes replicas to keep a metric near a target. It is the first autoscaler most teams use, and its defaults are sensible, but traffic that spikes needs tuning.

## What you will learn

- The scaling formula
- A v2 HPA with CPU and a custom metric
- Behavior policies and stabilization windows
- Readiness and startup effects
- Debugging an HPA that does not move

## The formula

The controller computes the desired replicas as the current replicas multiplied by the ratio of the current metric to the target, rounded up. Four pods at 90 percent CPU with a target of 60 percent gives four times 1.5, which is six. When there are several metrics, it computes a result for each and uses the largest. A tolerance of about ten percent avoids tiny changes.

## An HPA with two metrics

CPU is a lagging signal for many services. Requests per second or queue length often tracks load better. This HPA scales on CPU and on a per pod custom metric, and limits how fast it removes pods.

```yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: web
  namespace: shop
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: web
  minReplicas: 3
  maxReplicas: 30
  metrics:
    - type: Resource
      resource:
        name: cpu
        target:
          type: Utilization
          averageUtilization: 60
    - type: Pods
      pods:
        metric:
          name: http_requests_per_second
        target:
          type: AverageValue
          averageValue: "50"
  behavior:
    scaleUp:
      stabilizationWindowSeconds: 0
      policies:
        - type: Percent
          value: 100
          periodSeconds: 60
    scaleDown:
      stabilizationWindowSeconds: 300
      policies:
        - type: Pods
          value: 2
          periodSeconds: 60
```

## Behavior

By default the HPA scales up quickly and scales down slowly, using a five minute stabilization window that picks the highest recommendation seen in that window. The **behavior** block lets you set both directions. For spiky traffic, allow scale up to double every minute. For stateful or warm cache workloads, limit scale down to a couple of pods a minute so you do not throw away capacity just before the next wave.

## Startup effects

New pods take time to start and become ready. During that time they use a lot of CPU, which can trick the HPA into scaling further. Use readiness probes so a pod is not counted until it is ready, and tune the initial readiness delay of the controller if your startup spike is long. Make the application start fast, since scaling speed is limited by startup time more than by the HPA.

## What to scale on

Pick a metric that moves with load and drops when load drops. CPU suits compute bound services. Requests per second per pod suits web services with a known capacity per pod. Queue depth per worker suits consumers, and for that KEDA is often simpler. Memory is rarely a good signal for scaling out because many runtimes hold memory after the load ends.

## Debugging

When an HPA does not move, read its conditions and events.

```console
$ kubectl describe hpa web -n shop | sed -n '1,30p'
Conditions:
  Type            Status  Reason              Message
  AbleToScale     True    ReadyForNewScale    recommended size matches current size
  ScalingActive   False   FailedGetResourceMetric   failed to get cpu utilization: missing request for cpu
(this is a simulated illustration, not a real incident)
```

The most common causes are a missing CPU request, a missing metrics API, a target Deployment with a fixed replica count in Git that fights the HPA, and a maximum that is already reached. Do not set `replicas` in the Deployment manifest when an HPA manages it.

## Combining with other layers

The HPA needs capacity to schedule new pods. If the cluster is full, new pods stay Pending until a node autoscaler adds nodes, which takes minutes. Keep a small buffer of spare capacity for sudden spikes, or accept the delay for non critical services. Set a PodDisruptionBudget so scale down and node drains do not remove too many pods at once.

```diagram
title: HPA v2: metrics, behavior and tuning
node: m | Metrics | 0 | 1 | CPU, per pod and external metrics. | Missing request. | observe
node: h | HPA controller | 1 | 1 | Computes desired replicas. | Flapping. | process
node: d | Deployment | 2 | 1 | Runs the replicas. | Fixed replica count in Git. | service
node: n | Pending pods | 3 | 1 | Wait for node capacity. | No node autoscaler. | queue
edge: m | h
edge: h | d
edge: d | n
```

## Incident: Flapping between 3 and 30 replicas

> **Incident:** An HPA oscillated every few minutes, and the cache hit rate fell after each scale down.

```console
$ kubectl get hpa web -n shop -w
NAME   TARGETS    REPLICAS
web    35%/60%    30
web    88%/60%    30
web    41%/60%    3
(this is a simulated illustration, not a real incident)
```

Scale down had no policy, so a quiet minute dropped replicas to the minimum. The team added a scale down limit of two pods a minute, raised the minimum to the daily low, and measured the cache hit rate during scale events.

## Common mistakes

- No CPU request on the container
- Setting replicas in the manifest and also using an HPA
- Scaling on memory for runtimes that never release it
- Ignoring startup time
- No PodDisruptionBudget

```quiz
Q: How does the HPA choose between several metrics?
+ It uses the metric that gives the largest replica count
- It averages them :: It does not.
- It uses the first one :: No.
- It uses the smallest :: No.
> It scales enough to satisfy every metric.

Q: What does stabilizationWindowSeconds do on scale down?
+ Uses the highest recent recommendation to avoid flapping
- Stops the HPA :: No.
- Doubles the pods :: No.
- Resets the metric :: No.
> Slow scale down protects against spikes.

Q: Why might an HPA show FailedGetResourceMetric?
+ The container has no CPU request
- The node is large :: Unrelated.
- The image is old :: Unrelated.
- The namespace is new :: Unrelated.
> Utilization needs a request.

Q: What should you avoid in the Deployment when an HPA manages it?
+ A fixed replicas value in the manifest
- Labels :: Fine.
- Probes :: Recommended.
- Resources :: Needed.
> The two fight each other.
```

```cards
HPA :: Scales replica count from metrics
behavior :: Policies and windows for scale up and down
Stabilization window :: Time during which the highest recommendation wins
Pods metric :: A per pod custom metric
PodDisruptionBudget :: Limits voluntary pod removal
```
