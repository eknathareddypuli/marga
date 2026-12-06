---
title: Argo Workflows for pipelines and batch
minutes: 12
summary: Run multi-step jobs on Kubernetes with Argo Workflows: templates, DAGs, artifacts, retries and cron schedules, and keep them from flooding the cluster.
---

A Kubernetes Job runs one container to completion. Many real tasks have several steps with dependencies, such as fetch, transform, train and report. Argo Workflows describes that as a graph and runs each step as a pod.

## What you will learn

- Workflow, templates and WorkflowTemplate
- Steps and DAGs
- Artifacts, parameters and retries
- CronWorkflow and cleanup
- Limits that protect the cluster

## A graph of containers

A **Workflow** has templates. A container template runs one image. A DAG template lists tasks and their dependencies, so independent tasks run in parallel. A **WorkflowTemplate** stores a reusable definition that many workflows call.

```yaml
apiVersion: argoproj.io/v1alpha1
kind: Workflow
metadata: { generateName: etl- }
spec:
  entrypoint: main
  parallelism: 20
  ttlStrategy: { secondsAfterCompletion: 3600 }
  templates:
    - name: main
      dag:
        tasks:
          - { name: fetch, template: run, arguments: { parameters: [{ name: cmd, value: fetch }] } }
          - { name: load, template: run, dependencies: [fetch], arguments: { parameters: [{ name: cmd, value: load }] } }
    - name: run
      inputs: { parameters: [{ name: cmd }] }
      container:
        image: registry.example/etl:1.4
        command: [etl, "{{inputs.parameters.cmd}}"]
        resources: { requests: { cpu: 500m, memory: 512Mi } }
```

## Data and failures

Parameters pass small values between steps. **Artifacts** pass files through object storage. Add `retryStrategy` with a limit and backoff for steps that fail from transient causes.

## Schedules and cleanup

A **CronWorkflow** runs a workflow on a schedule and has a concurrency policy so a slow run does not overlap the next. Use a TTL strategy and pod garbage collection, or finished pods and logs pile up.

## Protect the cluster

Set `parallelism` on the workflow, requests and limits on every template, and a namespace quota. A fan out over a large list can create thousands of pods at once.

```diagram
title: A DAG workflow
node: fetch | Fetch data | 0 | 1 | Pulls inputs. | Source slow. | process
node: a | Transform A | 1 | 0 | Runs in parallel. | Memory limit. | process
node: b | Transform B | 1 | 2 | Runs in parallel. | Retry storms. | process
node: load | Load results | 2 | 1 | Waits for both. | Partial data. | store
edge: fetch | a
edge: fetch | b
edge: a | load
edge: b | load
```

## Incident: Two thousand pods at once

> **Incident:** A nightly fan out filled the cluster and delayed other workloads.

```console
$ kubectl get pods -n batch --no-headers | wc -l
2043
$ kubectl get pods -n batch | grep -c Pending
1790
(this is a simulated illustration, not a real incident)
```

A nightly workflow processed one task per input file and created about two thousand pods at the same moment. The nodes filled, the autoscaler struggled to add more, and unrelated services waited for scheduling. The team set a parallelism limit of fifty, added resource requests to every template, and used a TTL so finished pods were removed.

## Common mistakes

- Fanning out over a large list with no parallelism limit
- Leaving out resource requests on templates
- Never cleaning up finished workflows
- Letting a slow cron run overlap the next

```quiz
Q: What does a DAG template express?
+ Tasks and their dependencies
- A node pool :: No.
- A secret :: No.
- A network policy :: No.
> Independent tasks can run in parallel.

Q: What carries files between steps?
+ Artifacts in object storage
- Pod labels :: No.
- Node names :: No.
- DNS :: No.
> Artifacts pass larger data.

Q: What does parallelism protect?
+ The cluster from too many pods at once
- Image size :: No.
- TLS :: No.
- Logs only :: No.
> It limits concurrent pods in a workflow.

Q: Why use a TTL strategy?
+ Finished workflows and pods are cleaned up
- It makes pods faster :: No.
- It encrypts data :: No.
- It adds nodes :: No.
> Without it, old objects accumulate.
```

```cards
Workflow :: A run made of templates
WorkflowTemplate :: A reusable workflow definition
Artifact :: A file passed between steps
CronWorkflow :: A workflow on a schedule
```
