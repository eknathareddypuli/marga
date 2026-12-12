---
title: KEDA, event driven scaling and scale to zero
minutes: 13
summary: Scale workers on queue depth and other event sources with KEDA, including scaling to zero and back.
---

CPU is a poor signal for a worker that reads a queue. The queue length says how much work waits, and that is what you want to scale on. KEDA adds event driven scaling to Kubernetes and can scale a workload down to zero pods when there is nothing to do.

## What you will learn

- What KEDA adds on top of the HPA
- A ScaledObject for a queue consumer
- Scale to zero and the cost of cold starts
- ScaledJob for batch work
- Authentication to event sources

## How KEDA works

KEDA runs an operator and a metrics adapter. You create a **ScaledObject** that points at a Deployment and lists one or more **triggers**, such as a Kafka lag, an SQS queue length, a Prometheus query or a cron schedule. For scaling between one and many pods, KEDA creates and feeds a normal HPA. For scaling between zero and one, KEDA itself activates and deactivates the workload.

## A queue consumer

This ScaledObject scales a Deployment on the length of a RabbitMQ queue, aiming for 20 messages per pod, with a ceiling of 50 pods and the ability to scale to zero.

```yaml
apiVersion: keda.sh/v1alpha1
kind: ScaledObject
metadata:
  name: worker
  namespace: jobs
spec:
  scaleTargetRef:
    name: worker
  minReplicaCount: 0
  maxReplicaCount: 50
  pollingInterval: 15
  cooldownPeriod: 120
  triggers:
    - type: rabbitmq
      metadata:
        queueName: orders
        mode: QueueLength
        value: "20"
      authenticationRef:
        name: rabbitmq-auth
```

The **pollingInterval** says how often KEDA checks the source. The **cooldownPeriod** is how long it waits after the last activity before scaling to zero. Pick values from your latency target and the cost of a pod start.

## Scale to zero

A workload at zero pods costs nothing for compute, which suits batch, webhooks and nightly work. The price is a cold start for the first message: the pod must be scheduled, maybe a node added, an image pulled and the process started. For user facing paths keep a minimum of one or two pods. For HTTP workloads, pair KEDA with an HTTP add on or an event gateway that holds requests during the start.

## ScaledJob

When each message needs a separate run to completion, a **ScaledJob** creates one Kubernetes Job per batch of messages instead of scaling a Deployment. This fits video processing or report generation, where a long task should not be interrupted by a scale down. Set a limit on parallel jobs and a sensible job timeout.

## Authentication

Triggers need credentials for the queue or the metrics source. KEDA defines a **TriggerAuthentication** object that reads from a Secret or a cloud identity, so the ScaledObject holds no password. Prefer workload identity on your cloud over long lived keys, and give the identity read only access to queue metadata.

## Choosing a trigger value

Estimate the work one pod can finish in the time your latency target allows, and use that as the per pod value. If a pod processes ten messages a second and the target is to clear a backlog in ten seconds, a value of 100 messages per pod fits. Measure, then adjust. A value that is too low creates too many pods that fight for the same database.

## Protect the downstream

Scaling a consumer to 50 pods can overload a database or an external API. Cap the maximum replicas by what the downstream can bear, add connection pooling, and use the queue as the buffer it was meant to be. Autoscaling that melts the database is not a success.

```diagram
title: KEDA, event driven scaling and scale to zero
node: q | Queue or event source | 0 | 0 | Kafka, SQS, RabbitMQ, Prometheus. | Credentials expire. | queue
node: k | KEDA operator | 1 | 1 | Polls and activates. | Interval too slow. | process
node: h | HPA | 1 | 2 | Scales from one to many. | Max too high. | service
node: w | Worker pods | 2 | 1 | Consume the work. | Cold start. | service
edge: q | k
edge: k | h
edge: h | w
edge: k | w
```

## Incident: Fifty workers and one database

> **Incident:** A backlog caused KEDA to scale a consumer to 50 pods, which exhausted database connections.

```console
$ kubectl logs deploy/worker -n jobs --tail=2
FATAL: remaining connection slots are reserved for non-replication superuser connections
FATAL: remaining connection slots are reserved for non-replication superuser connections
(this is a simulated illustration, not a real incident)
```

The database allowed 100 connections and each pod used five. The team capped the maximum at 12 pods, added a connection pooler, and made the backlog alert fire on age of the oldest message instead of on pod count.

## Common mistakes

- Scaling to zero on a user facing path
- A maximum that exceeds what the downstream can bear
- Long lived queue credentials in the manifest
- A cooldown shorter than the cold start
- Scaling on CPU for a queue worker

```quiz
Q: What does KEDA add to Kubernetes autoscaling?
+ Event driven triggers and scale to zero
- A new scheduler :: No.
- Node provisioning :: That is Karpenter.
- A service mesh :: No.
> It feeds the HPA and handles zero to one.

Q: What does cooldownPeriod control?
+ How long to wait after the last activity before scaling to zero
- The polling rate :: That is pollingInterval.
- The image pull time :: No.
- The node drain time :: No.
> Avoid rapid zero and back.

Q: When is a ScaledJob better than a ScaledObject?
+ Each message needs a separate run to completion
- For web servers :: No.
- For DaemonSets :: No.
- For databases :: No.
> It creates Jobs instead of scaling a Deployment.

Q: What is the risk of a very high maxReplicaCount?
+ Overloading the downstream system
- Fewer logs :: No.
- Slower polling :: No.
- Higher image size :: No.
> Cap by what the dependency can bear.
```

```cards
KEDA :: Event driven autoscaling for Kubernetes
ScaledObject :: Links a workload to triggers
ScaledJob :: Creates Jobs per batch of events
TriggerAuthentication :: Credentials for a trigger source
Cold start :: The delay to start a pod from zero
```
