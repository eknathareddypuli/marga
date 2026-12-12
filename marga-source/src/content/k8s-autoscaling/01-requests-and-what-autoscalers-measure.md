---
title: Requests and what autoscalers measure
minutes: 12
summary: See why resource requests drive scheduling, scaling and cost, and how the metrics pipeline feeds every autoscaler.
---

Autoscaling looks like magic until you see the inputs. Every autoscaler in Kubernetes reads a number, compares it to a target and changes a count or a size. If the number is wrong, the scaling is wrong, and the most common wrong number is the resource request.

## What you will learn

- What requests and limits mean to the scheduler and the kernel
- Why utilization is measured against the request
- The layers of autoscaling: pods, pod size and nodes
- Where metrics come from
- How requests turn into your cloud bill

## Requests and limits

A **request** is what the scheduler reserves for a container. A pod fits on a node only if the sum of requests fits in the node's allocatable capacity. A **limit** is a ceiling the kernel enforces: CPU above the limit is throttled, and memory above the limit gets the container killed. The scheduler never looks at actual usage when placing a pod, only at requests.

## Utilization is relative to the request

When the Horizontal Pod Autoscaler reports "70 percent CPU", it means usage divided by the request, not by the node size. A pod that requests 100m and uses 70m is at 70 percent. If the request is 1000m for the same workload, it is at 7 percent and will never scale out, while the node reserves ten times the CPU you need. So wrong requests break both scaling and cost.

## Three layers

Pods can be added or removed, which is horizontal scaling, done by the HPA or KEDA. Pods can be made bigger or smaller, which is vertical scaling, advised by the VPA. Nodes can be added or removed to fit the pods, done by the Cluster Autoscaler or Karpenter. The layers work together: more pods need more nodes, and bigger pods change how many fit per node. Changing two layers at once with similar goals can cause oscillation, so give each a clear job.

## Where the numbers come from

The kubelet reports container usage, and **metrics-server** aggregates it and serves the Metrics API that `kubectl top` and the HPA read. Without it, resource based autoscaling does nothing. For custom or external metrics, an adapter such as the Prometheus adapter or KEDA exposes them through the custom or external metrics APIs. Metrics are sampled every 15 seconds or so, so autoscaling is always a little behind demand.

```console
$ kubectl top pod -n shop
NAME                   CPU(cores)   MEMORY(bytes)
web-6d9c7b8f5d-2xk4q   74m          180Mi
web-6d9c7b8f5d-9lq7z   81m          176Mi
$ kubectl get pod web-6d9c7b8f5d-2xk4q -n shop -o jsonpath='{.spec.containers[0].resources}'
{"limits":{"memory":"256Mi"},"requests":{"cpu":"100m","memory":"192Mi"}}
```

## Requests are your bill

On a cloud, you pay for nodes, and nodes are sized by the requests of the pods on them. If every pod requests twice what it uses, you pay for about twice the nodes. Look at the gap between requested and used CPU and memory per namespace. That gap is the cheapest saving available, and it needs no new tools, only measurement and honest requests.

## A practical starting rule

Set the memory request equal to the memory limit so a pod is not killed because a neighbour used the memory it was counting on. Set the CPU request near the typical usage and consider leaving the CPU limit off, since throttling can add latency even when the node is idle. Record the reasoning for any exception.

```diagram
title: Requests and what autoscalers measure
node: k | Kubelet | 0 | 0 | Reports container usage. | Stale data. | service
node: m | metrics-server | 0 | 2 | Serves the Metrics API. | Not installed. | observe
node: a | Autoscalers | 1 | 1 | Compare usage to the request. | Wrong request. | process
node: n | Nodes | 2 | 1 | Sized by the sum of requests. | Wasted capacity. | store
edge: k | m
edge: m | a
edge: a | n
```

## Incident: The service that never scaled

> **Incident:** An HPA targeting 70 percent CPU stayed at its 2 replica minimum during a traffic spike, and latency rose.

```console
$ kubectl get hpa web -n shop
NAME   REFERENCE        TARGETS   MINPODS   MAXPODS   REPLICAS
web    Deployment/web   9%/70%    2         10        2
(this is a simulated illustration, not a real incident)
```

The CPU request was 2 cores for a pod that used about 150 millicores, so utilization never reached the target. The request was lowered to 250m, the HPA began to react, and the saved capacity let two nodes be removed.

## Common mistakes

- Copying requests from another service
- Treating limits as if they affect scheduling
- Running HPA without metrics-server
- Memory limit far above the request
- Changing HPA and VPA on the same metric

```quiz
Q: What does the scheduler use to place a pod?
+ Requests
- Current usage :: It does not look at it.
- Limits :: Not for placement.
- Node names :: Not the rule.
> Pods fit by the sum of requests.

Q: What is CPU utilization in the HPA relative to?
+ The container's CPU request
- The node size :: Not the base.
- The limit :: Not the base.
- Memory :: Different resource.
> A big request makes utilization look small.

Q: What serves the Metrics API for kubectl top and the HPA?
+ metrics-server
- etcd :: Not its job.
- CoreDNS :: Not its job.
- kube-proxy :: Not its job.
> Without it, resource scaling fails.

Q: What happens when memory use exceeds the limit?
+ The container is killed
- It is throttled :: That is CPU.
- It is paused :: No.
- Nothing :: Not true.
> Memory cannot be throttled.
```

```cards
Request :: The amount the scheduler reserves for a container
Limit :: The ceiling the kernel enforces
metrics-server :: Serves the Metrics API from kubelet data
HPA :: Changes the number of pods
Right sizing :: Matching requests to real usage
```
