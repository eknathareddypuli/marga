---
title: Autoscaling inference with KEDA and queue depth
minutes: 12
summary: Scale model servers on queue length and concurrency instead of CPU, plan for cold starts, and decide when scale to zero is worth it.
---

Autoscaling decides how many model replicas run. The right signal is demand that waits, and the hard part is that new replicas take minutes to become useful.

## What you will learn

- Signals: queue depth, concurrency and tokens
- KEDA ScaledObject with a Prometheus trigger
- Cold start and warm pools
- Scale to zero and its trade-offs
- Cooldown and flapping

## Pick the signal

CPU does not track GPU load. Better signals are the number of **waiting requests** per replica, the number of running requests compared with a target concurrency, or tokens per second against capacity. Model servers such as vLLM expose these as metrics.

## KEDA

KEDA turns an external metric into scaling for a Deployment through a ScaledObject.

```yaml
apiVersion: keda.sh/v1alpha1
kind: ScaledObject
metadata: { name: llm, namespace: ml }
spec:
  scaleTargetRef: { name: llm }
  minReplicaCount: 1
  maxReplicaCount: 8
  cooldownPeriod: 600
  triggers:
    - type: prometheus
      metadata:
        serverAddress: http://prometheus.monitoring:9090
        query: sum(vllm:num_requests_waiting)
        threshold: "4"
```

## Cold starts

A new replica needs a node with a free GPU, the image, the weights and a warm up. That can take many minutes. Reduce it with images and weights cached on nodes, a small pool of spare GPU nodes, and a floor of warm replicas.

## Scale to zero

Scaling to zero saves money for models that are idle for hours. It is wrong for interactive services where the first user would wait minutes. Use it for batch jobs and rarely used models, and tell users to expect a delay.

## Avoid flapping

Set a long cooldown for scale down. Removing a replica that took ten minutes to start, because of a short dip, wastes the work.

```diagram
title: Scaling inference from a queue signal
node: met | Queue metric | 0 | 1 | Waiting requests. | Metric lag. | store
node: keda | KEDA | 1 | 1 | Reads and decides. | Wrong threshold. | process
node: dep | Deployment | 2 | 1 | Adds replicas. | Slow to start. | service
node: gpu | GPU nodes | 3 | 1 | Capacity pool. | None free means pending. | service
edge: met | keda
edge: keda | dep
edge: dep | gpu
```

## Incident: First users waited four minutes

> **Incident:** Scale to zero left no replica at the start of the working day.

```console
$ kubectl get scaledobject llm -n ml
NAME MIN MAX READY ACTIVE
llm 0 8 True False
$ kubectl get pods -n ml -l app=llm
No resources found in ml namespace.
(this is a simulated illustration, not a real incident)
```

An internal assistant scaled to zero overnight to save GPU cost. At nine in the morning the first requests found no replica, a new GPU node had to join, the weights had to load, and users waited four minutes for a reply. The team set a floor of one warm replica during working hours and scheduled it with a cron trigger, and kept scale to zero for the batch models.

## Common mistakes

- Scaling on CPU for a GPU model server
- Setting a very short scale down cooldown
- Scaling to zero for interactive models
- Ignoring node provisioning time in the plan

```quiz
Q: Which signal suits inference scaling?
+ Waiting requests per replica
- Pod age :: No.
- Disk size :: No.
- Image tag :: No.
> Queue depth tracks demand that has not been served.

Q: What does KEDA's ScaledObject do?
+ Scales a workload from an external metric
- Builds images :: No.
- Stores weights :: No.
- Replaces the scheduler :: No.
> It connects metrics to scaling.

Q: Why avoid scale to zero for interactive models?
+ Cold starts take minutes
- It costs more :: No.
- It breaks DNS :: No.
- It removes logs :: No.
> The first user waits for the model to load.

Q: Why set a long scale down cooldown?
+ Replicas are slow and costly to start
- Metrics are free :: No.
- It saves nodes :: No.
- It speeds loading :: No.
> Short dips should not remove warm capacity.
```

```cards
ScaledObject :: KEDA resource that links a metric to scaling
Queue depth :: Requests waiting for a replica
Warm pool :: Ready capacity held for fast response
Cooldown :: Wait before scaling down
```
