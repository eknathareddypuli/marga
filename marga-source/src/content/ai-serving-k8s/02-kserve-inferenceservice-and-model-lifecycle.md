---
title: KServe: InferenceService and the model lifecycle
minutes: 12
summary: Deploy models with the InferenceService resource, pick a runtime, choose a deployment mode and roll out new versions with a canary.
---

KServe adds a Kubernetes resource called InferenceService. You describe the model and how it should run, and the controller creates the server, the route and the scaling.

## What you will learn

- The InferenceService resource
- Serving runtimes and model formats
- Raw deployment and serverless modes
- Canary rollouts and traffic splits
- Storage, cache and versioning

## One resource per model

```yaml
apiVersion: serving.kserve.io/v1beta1
kind: InferenceService
metadata: { name: sentiment, namespace: ml }
spec:
  predictor:
    model:
      modelFormat: { name: huggingface }
      storageUri: s3://models/sentiment/v7/
    minReplicas: 1
    maxReplicas: 6
```

The controller picks a **ServingRuntime** that supports the model format, starts pods, creates a service and a route, and reports a status you can read with `kubectl get inferenceservice`.

## Deployment modes

In **serverless mode** KServe uses Knative, which can scale to zero and handles request based scaling. In **raw deployment mode** it creates ordinary Deployments and Services and you scale with HPA or KEDA. Raw mode has fewer moving parts. Serverless mode saves money for models used rarely, but cold starts matter for big models.

## Canary

```yaml
spec:
  predictor:
    canaryTrafficPercent: 10
    model:
      storageUri: s3://models/sentiment/v8/
```

A new revision takes ten percent of traffic while the previous revision keeps the rest. Compare error rate, latency and quality, then raise the share or roll back.

## Versioning

Use a new immutable path for each model version. Reusing a path with new files breaks caches, makes rollback unclear and hides which weights served a request.

```diagram
title: From manifest to traffic
node: man | InferenceService | 0 | 1 | Declares the model. | Wrong runtime. | process
node: ctl | KServe controller | 1 | 1 | Builds the server. | Controller down stalls changes. | service
node: rev | Revisions | 2 | 1 | Old and new pods. | Both cost GPUs. | store
node: route | Traffic split | 3 | 1 | Canary percent. | Bad share harms users. | service
edge: man | ctl
edge: ctl | rev
edge: rev | route
```

## Incident: Half the traffic got the old model

> **Incident:** A new revision served stale weights because a cache was keyed on the path.

```console
$ kubectl get inferenceservice sentiment -n ml
NAME READY PREV LATEST PREVROLLEDOUTREVISION LATESTREADYREVISION
sentiment True 90 10 sentiment-predictor-00006 sentiment-predictor-00007
(this is a simulated illustration, not a real incident)
```

A team updated model files in place at the same storage path and deployed a new revision. A node cache keyed on the path kept the older files, so half the pods served the previous model for a day while dashboards showed no errors. They moved to a new immutable path per version, added the model hash to the response headers, and checked it during canaries.

## Common mistakes

- Updating model files in place at the same path
- Using serverless scale to zero for a model with a long load time
- Sending a canary without comparing quality
- Leaving the old revision running after the rollout

```quiz
Q: What does an InferenceService describe?
+ The model, its runtime and scaling
- A node pool :: No.
- A DNS zone :: No.
- A secret store :: No.
> The controller builds the server and route from it.

Q: What is serverless mode good for?
+ Scale to zero for rarely used models
- The fastest cold start :: No.
- Removing GPUs :: No.
- Replacing Kubernetes :: No.
> It saves cost when idle, but big models cold start slowly.

Q: What does canaryTrafficPercent do?
+ Sends a share of traffic to the new revision
- Deletes the old model :: No.
- Changes the cluster :: No.
- Encrypts storage :: No.
> It lets you test a model on a small share first.

Q: Why use a new path per model version?
+ It keeps caches correct and rollback clear
- Paths cost less :: No.
- It hides weights :: No.
- It speeds DNS :: No.
> Immutable paths show exactly which weights served.
```

```cards
InferenceService :: KServe resource for serving a model
ServingRuntime :: The server that runs a model format
Raw deployment :: Plain Deployments without Knative
Canary percent :: Share of traffic for a new revision
```
