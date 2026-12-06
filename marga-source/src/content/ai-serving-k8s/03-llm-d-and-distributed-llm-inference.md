---
title: llm-d and distributed LLM inference
minutes: 13
summary: Learn how large language model serving is split across pods, why routing by cache matters, and what a Kubernetes native stack such as llm-d adds on top of vLLM.
---

One GPU may not hold a large model, and one replica may not serve all the traffic. Distributed inference splits the work and routes requests with care. llm-d is an open project that builds this on Kubernetes with vLLM.

## What you will learn

- Why large models need more than replicas
- Prefill and decode and why they differ
- Cache aware routing
- The inference gateway on Kubernetes
- What to measure after each change

## Prefill and decode

Serving has two phases. **Prefill** reads the whole prompt and is limited by compute. **Decode** produces one token at a time and is limited by memory bandwidth. They stress the GPU in different ways, so some systems run them on separate pools of pods and pass the cache between them. This helps at large scale but adds network cost and complexity, so test it against your own traffic first.

## Routing matters

A plain round robin balancer ignores cache state. If many requests share a long system prompt, sending them to the replica that already holds that **prefix cache** saves compute and lowers time to first token. A gateway that knows queue length, memory use and cache contents can choose better.

## The inference gateway

The Gateway API Inference Extension lets a Kubernetes gateway pick a model server pod using these signals. You declare pools of model servers and models, and the gateway routes inside the pool, with priorities so important traffic is served first.

## Measure the change

Record cache hit rate, time to first token, tokens per second per GPU and tail latency before and after. A routing change that raises hit rate but overloads one replica is not an improvement.

```diagram
title: Routing in a distributed inference stack
node: client | Client | 0 | 1 | Sends prompts. | Long prompts cost more. | service
node: gw | Inference gateway | 1 | 1 | Picks a replica. | Bad signals mislead. | process
node: pool | Model server pool | 2 | 1 | vLLM replicas. | Uneven load. | service
node: cache | Prefix caches | 3 | 1 | Reuse of prompt work. | Evicted when full. | store
edge: client | gw
edge: gw | pool
edge: pool | cache
```

## Incident: Rebuilding the same prompt on every replica

> **Incident:** GPU use was high but throughput was low because every replica recomputed shared prompts.

```console
$ kubectl get inferencepool -n llm
NAME AGE
chat-pool 12d
$ kubectl get httproute -n llm
chat-route 12d
(this is a simulated illustration, not a real incident)
```

An assistant sent a long shared system prompt with every request. A round robin balancer spread requests evenly, so every replica recomputed the same prefix. GPU use looked high while throughput stayed flat. The team moved to an inference aware gateway that preferred replicas with the matching prefix cache, and time to first token fell while the same GPUs served more requests.

## Common mistakes

- Splitting prefill and decode before measuring whether it helps
- Using round robin for traffic with long shared prompts
- Measuring only average latency
- Ignoring the network cost of moving cache between pods

```quiz
Q: What is the prefill phase?
+ Reading the whole prompt, limited by compute
- Producing tokens one by one :: No.
- Downloading weights :: No.
- Closing connections :: No.
> Prefill processes the prompt in one pass.

Q: Why does cache aware routing help?
+ Requests reuse prompt work already held by a replica
- It removes GPUs :: No.
- It encrypts traffic :: No.
- It changes the model :: No.
> Matching prefix caches saves compute and first token time.

Q: What does an inference gateway use to choose a pod?
+ Signals such as queue, memory and cache state
- Only pod age :: No.
- Only node name :: No.
- A random number :: No.
> It routes with model server signals.

Q: What should you record after a routing change?
+ Cache hit rate, time to first token and tail latency
- Only CPU :: No.
- Only pod count :: No.
- Node names :: No.
> Several signals together show a real gain.
```

```cards
Prefill :: Prompt processing phase
Decode :: Token by token generation phase
Prefix cache :: Saved work for a shared prompt start
Inference gateway :: A gateway that routes by model server signals
```
