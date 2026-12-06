---
title: The shape of inference on Kubernetes
minutes: 12
summary: See what makes model serving different from a normal web service: large weights, GPU memory, long and uneven requests, and slow cold starts.
---

A model server turns a request into tokens or predictions using weights that may be tens of gigabytes. That changes almost every operating habit you use for ordinary services.

## What you will learn

- What a model server does and why it is heavy
- Memory, batching and the KV cache
- Time to first token and tokens per second
- Slow starts and readiness
- Where Kubernetes helps and where it does not

## A heavy, uneven workload

Weights must sit in GPU memory before the first request. A large model can take minutes to download and load. Requests also differ a lot: one prompt may produce ten tokens, another two thousand, so request time is not uniform and CPU is a poor signal of load.

## Memory is the limit

GPU memory holds the weights and the **KV cache**, which stores attention data for each active request. When the cache is full the server queues or rejects work. Batching several requests together raises throughput, but a larger batch uses more cache and can raise latency.

## What to measure

Track **time to first token**, **tokens per second**, queue length, GPU memory and error rate. Average latency hides the long tail that users notice in long answers.

## Start up and readiness

A pod is not ready until the model is loaded and a test request succeeds. Cache weights on a fast volume or an image layer close to the node so scale up does not download them every time.

```diagram
title: A request through a model server
node: gw | Gateway | 0 | 1 | Routes requests. | Wrong routing wastes cache. | service
node: q | Request queue | 1 | 1 | Holds waiting work. | Long queue means timeouts. | store
node: gpu | Model on GPU | 2 | 1 | Weights and KV cache. | Memory full stops work. | process
node: out | Token stream | 3 | 1 | Replies as it goes. | Slow first token. | service
edge: gw | q
edge: q | gpu
edge: gpu | out
```

## Incident: Scaling while the model was still loading

> **Incident:** New pods started but could not serve for minutes and timeouts spread.

```console
$ kubectl get pods -l app=llm
llm-6d8 1/1 Running 0 3m
llm-9fa 0/1 Running 0 40s
$ kubectl logs llm-9fa | tail -1
Loading model weights 41 percent
(this is a simulated illustration, not a real incident)
```

A team served a large model with a CPU based autoscaler. Load rose, the scaler added pods, and each new pod spent minutes loading weights while still marked ready. Traffic reached pods that could not answer, and timeouts spread. They added a readiness check that sent a test prompt, cached weights on a node volume, and scaled on queue depth.

## Common mistakes

- Marking the pod ready before the model is loaded
- Scaling on CPU for a GPU workload
- Downloading weights on every start
- Watching average latency only

```quiz
Q: Why is CPU a poor autoscaling signal for inference?
+ Work is bound by GPU and request length
- CPU is always zero :: No.
- Pods have no CPU :: No.
- GPUs use no memory :: No.
> Requests differ widely and the GPU is the limit.

Q: What does the KV cache hold?
+ Attention data for active requests
- The model image :: No.
- Pod logs :: No.
- Node labels :: No.
> It stores per request state, and it limits concurrency.

Q: When should the pod be ready?
+ After the model is loaded and a test request works
- When the container starts :: No.
- Before weights load :: No.
- When CPU is idle :: No.
> Ready must mean it can serve.

Q: Which measure do users notice first?
+ Time to first token
- Node uptime :: No.
- Image size :: No.
- Cluster name :: No.
> It is the delay before an answer begins.
```

```cards
KV cache :: GPU memory for per request attention data
Time to first token :: Delay before the answer starts
Batching :: Serving several requests together
Readiness probe :: The check that says the model can serve
```
