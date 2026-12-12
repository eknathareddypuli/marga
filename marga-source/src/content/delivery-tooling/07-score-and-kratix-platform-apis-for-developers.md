---
title: Score and Kratix: platform APIs for developers
minutes: 13
summary: Let developers describe what a workload needs in a portable spec with Score, and offer self-service services with Kratix Promises, while the platform team owns how they are built.
---

Developers care about what a service needs: a container, a port, a database. They should not need to master every Kubernetes field. Score and Kratix are two ways to give them a smaller interface while the platform keeps control.

## What you will learn

- The problem with every team writing manifests
- Score: a workload spec and resource requests
- Kratix: Promises and resource requests
- Pipelines, destinations and policy
- Versioning the platform contract

## A smaller interface

If every team writes full manifests, each picks its own limits, probes and labels, and a security default cannot be changed centrally. A platform offers a smaller contract that says what is needed, then builds the details itself.

## Score

A **score.yaml** describes a workload: containers, ports and the **resources** it needs, such as a database or a DNS name. Score does not run anything. An implementation, such as score-k8s or score-compose, turns the spec into manifests for the target, and the platform decides how a database is provided there.

```yaml
apiVersion: score.dev/v1b1
metadata: { name: shop-api }
containers:
  api:
    image: registry.example/shop-api:1.9
    variables: { DB_URL: "${resources.db.url}" }
service:
  ports: { web: { port: 8080 } }
resources:
  db: { type: postgres }
```

## Kratix

Kratix lets a platform team publish a **Promise**, which describes a service such as a database, the API for requesting it and the pipeline that fulfils each request. A developer creates a small resource request. Kratix runs the pipeline and schedules the work to a destination cluster.

## Policy and pipelines

Put checks and defaults in the pipeline: naming rules, backup settings, approved regions. The developer's request stays short, and every result follows the same rules.

## Version the contract

The spec is an API. Version it, document changes, and support old versions for a period so teams can move on their own schedule.

```diagram
title: Developer request to running service
node: dev | Developer spec | 0 | 1 | Short and portable. | Missing needs. | store
node: pipe | Platform pipeline | 1 | 1 | Adds defaults and policy. | One bug hits all. | process
node: dest | Destination cluster | 2 | 1 | Runs the service. | Wrong placement. | service
node: svc | Running service | 3 | 1 | Ready for traffic. | Drift later. | service
edge: dev | pipe
edge: pipe | dest
edge: dest | svc
```

## Incident: A default change in forty repositories

> **Incident:** Raising a memory default needed a pull request in every team repository.

```console
$ score-k8s generate score.yaml
wrote manifests.yaml
$ grep -c "memory:" manifests.yaml
2
(this is a simulated illustration, not a real incident)
```

Each team kept its own Kubernetes manifests. When the platform team needed to raise a default memory request and add a security setting, it had to ask forty teams to change forty repositories, and many never did. The platform introduced a small workload spec and generated manifests in a central pipeline. The next default change shipped once and reached every service on its next deploy.

## Common mistakes

- Letting every team hand write full manifests
- Hiding the generated output so nobody can debug it
- Changing the spec without versioning or notice
- Offering a spec so small that real needs cannot be expressed

```quiz
Q: What does a Score file describe?
+ What a workload needs, independent of where it runs
- A cluster build :: No.
- A DNS zone :: No.
- A secret store :: No.
> It states containers, ports and resource needs.

Q: What is a Kratix Promise?
+ A packaged service with an API and a fulfilment pipeline
- A cluster :: No.
- A container image :: No.
- A log format :: No.
> It defines the request API and how it is fulfilled.

Q: Where should defaults and policy live?
+ In the platform pipeline
- In every team repository :: No.
- In chat :: No.
- Nowhere :: No.
> One place means one change reaches all services.

Q: Why version the spec?
+ Teams can move on their own schedule
- Versions cost less :: No.
- It hides changes :: No.
- It removes tests :: No.
> Contracts need stable change control.
```

```cards
score.yaml :: A portable workload specification
Promise :: A Kratix definition of a service and its pipeline
Destination :: A cluster where Kratix schedules work
Resource request :: A developer's ask for a service
```
