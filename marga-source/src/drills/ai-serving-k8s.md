## Timeouts while pods start
level: junior
New model pods are marked ready but requests to them time out for minutes.

```text
$ kubectl logs llm-9fa | tail -1
Loading model weights 41 percent
```
? What should change?
+ Make readiness depend on the model being loaded and a test request working
- Scale to fifty pods
- Turn off readiness checks
why: Ready must mean the pod can serve.. This is the safest first step.

## Out of memory on a large model
level: junior
A job asked for one GPU and failed with out of memory while a bigger GPU is free elsewhere.

```text
$ kubectl describe pod train-1 | grep -i gpu
nvidia.com/gpu: 1
```
? What fixes the placement?
+ Request a device with a minimum memory size through a ResourceClaim
- Add more CPU
- Restart the node
why: A bare count cannot say which GPU is needed.. This is the safest first step.

## The first users wait four minutes
level: mid
An internal assistant scales to zero overnight and is slow every morning.

```text
$ kubectl get scaledobject llm -n ml
llm MIN 0 MAX 8 ACTIVE False
```
? What is a good change?
+ Keep one warm replica during working hours and keep scale to zero for batch models
- Remove autoscaling
- Use a smaller cluster
why: Interactive models should not cold start for users..

## Good speed, worse answers
level: mid
A cheaper model passed a speed test and was released to everyone. Tickets about wrong summaries rose.

```text
$ kubectl get inferenceservice assistant -n ml
assistant True 100 0
```
? What was missing from the rollout?
+ A golden set quality gate, shadow traffic and a canary before full traffic
- Faster GPUs
- More replicas
why: Speed alone does not show quality.. This is the safest first step.

## Same prompt computed on every replica
level: senior
GPU use is high but throughput is flat. Requests share a long system prompt.

```text
$ curl -s prometheus/api/v1/query?query=vllm_prefix_cache_hit_rate
0.04
```
? What change should you test?
+ Cache aware routing through an inference gateway
- A larger load balancer
- More logging
why: Matching prefix caches saves repeated prompt work..
