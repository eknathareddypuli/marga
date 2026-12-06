---
title: AI model serving on Kubernetes
summary: Serving signals, KServe and DRA objects, scaling and release checks.
module: ai-serving-k8s
---

## Signals to watch

| Signal | Meaning |
|--------|---------|
| Time to first token | Delay before an answer starts |
| Tokens per second | Throughput of a replica |
| Waiting requests | Demand not yet served |
| GPU memory and KV cache | The real capacity limit |
| Cost per 1k tokens | Spend tied to output |

## Objects

| Object | Job |
|--------|-----|
| InferenceService | Declares a model, runtime and scaling |
| ServingRuntime | Server that runs a model format |
| InferencePool | Group of model servers behind a gateway |
| ResourceClaim | Asks for a device by properties |
| ScaledObject | Scales from an external metric |

## Release checks

| Step | Gate |
|------|------|
| Shadow traffic | Quality and latency compared, no user impact |
| Canary | Small live share with error and latency budgets |
| Full rollout | Old model kept warm for rollback |

## Handy commands

```bash
kubectl get inferenceservice -n ml
```

```bash
kubectl get resourceclaim -n ml
```

```bash
kubectl get scaledobject -n ml
```

```bash
kubectl logs deploy/llm -n ml --tail=20
```

```bash
kubectl describe pod llm-0 -n ml | grep -A5 Events
```

```bash
kubectl top pod -n ml
```

## Watch out for

- Marking the pod ready before the model is loaded
- Scaling a GPU workload on CPU
- Scale to zero for interactive models
- Updating model files in place at the same path
- Judging a cheaper model by speed alone

> **Warning:** Large model weights make cold starts slow. Do not scale to zero on a path with a latency target unless you have measured the start time.

> **Warning:** Scale model servers on queue depth, not CPU. CPU stays low while requests wait for the GPU.

> **Warning:** A GPU reserved but idle still costs full price. Track utilisation and release unused claims.

> **Warning:** Send shadow traffic before shifting real users to a new model, and watch quality as well as latency.
