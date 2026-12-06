## What does Flux do and how do you find out why it is stuck?
level: junior
Flux controllers fetch configuration from Git or an OCI registry and reconcile the cluster to match. When it is stuck I run flux get to see the Ready condition and read the event message, which usually names a missing dependency, an invalid manifest or a failed health check.

## How do you order applications that depend on CRDs or infrastructure in Flux?
level: mid
I split cluster setup and applications into separate Kustomizations, use dependsOn so apps wait for the infrastructure one, and enable wait or health checks so a Kustomization is ready only when its workloads are healthy.

## How do you keep an Argo Workflows fan out from overwhelming a cluster?
level: mid
I set a parallelism limit on the workflow, resource requests on every template, a namespace quota and a TTL for finished pods. I test the fan out size before the schedule runs and use a cron concurrency policy so runs do not overlap.

## How do you introduce an update bot without flooding the team?
level: mid
I start with a schedule and a limit on open pull requests, group related updates, add a minimum release age, and automerge only patch updates that good tests can judge. I run one tool per repository and review major updates by hand.

## How does a Harbor proxy cache improve reliability?
level: senior
Nodes pull public images through Harbor, which stores the layers, so public rate limits and outages no longer stop pods from starting during a scale up. It also lets me scan what we run, apply access control and mirror critical images to a second site.
