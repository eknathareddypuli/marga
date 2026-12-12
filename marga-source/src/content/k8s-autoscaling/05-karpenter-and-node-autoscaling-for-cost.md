---
title: Karpenter and node autoscaling for cost
minutes: 15
summary: Provision nodes just in time with Karpenter, choose instance types and spot capacity with NodePools, and consolidate to cut the bill safely.
---

Pods are only half of autoscaling. Pending pods need nodes, and idle nodes cost money. Karpenter watches for pods that cannot be scheduled, launches nodes that fit them, and removes or replaces nodes that are empty or underused.

## What you will learn

- How Karpenter differs from the Cluster Autoscaler
- NodePool and node class objects
- Spot capacity and diversification
- Consolidation, disruption budgets and safety
- Cost controls and what to watch

## Cluster Autoscaler versus Karpenter

The Cluster Autoscaler scales pre defined node groups up and down, so you choose instance types in advance and it picks a group. Karpenter has no groups. It reads the requests, selectors and constraints of the pending pods, and picks from the instance types you allow, launching a node that fits them well. It also looks for ways to repack workloads onto fewer or cheaper nodes. Karpenter was built for AWS, and providers for other clouds exist or are in progress, so check support for your platform.

## NodePool and node class

A **NodePool** says what kinds of nodes may be created: requirements on architecture, capacity type and instance family, a CPU limit for the pool, and how disruption works. A **node class** is cloud specific and says how to build the node, such as the image, subnets, security groups and role. On AWS this is an **EC2NodeClass**.

```yaml
apiVersion: karpenter.sh/v1
kind: NodePool
metadata:
  name: general
spec:
  template:
    spec:
      nodeClassRef:
        group: karpenter.k8s.aws
        kind: EC2NodeClass
        name: default
      requirements:
        - key: karpenter.sh/capacity-type
          operator: In
          values: ["spot", "on-demand"]
        - key: kubernetes.io/arch
          operator: In
          values: ["amd64", "arm64"]
        - key: karpenter.k8s.aws/instance-category
          operator: In
          values: ["c", "m", "r"]
  limits:
    cpu: "1000"
  disruption:
    consolidationPolicy: WhenEmptyOrUnderutilized
    consolidateAfter: 1m
```

```yaml
apiVersion: karpenter.k8s.aws/v1
kind: EC2NodeClass
metadata:
  name: default
spec:
  role: KarpenterNodeRole-demo
  amiSelectorTerms:
    - alias: al2023@latest
  subnetSelectorTerms:
    - tags:
        karpenter.sh/discovery: demo
  securityGroupSelectorTerms:
    - tags:
        karpenter.sh/discovery: demo
```

Pinning the image alias to `latest` rolls nodes to new images automatically, which is convenient for development and risky for production. Pin a version and update it through review.

## Spot capacity

Spot instances cost much less than on demand and can be reclaimed with a short warning. They suit stateless, restart tolerant work. Allow many instance types and sizes so there is always capacity somewhere, and keep critical or stateful pods on on demand capacity using a node selector or a separate NodePool. Handle the interruption notice by letting Karpenter drain the node, and make sure pods have a termination grace period that is long enough to finish in flight work.

## Consolidation and disruption

Consolidation deletes empty nodes and replaces underused ones with fewer or cheaper nodes by moving pods. This saves money and also causes pod restarts. Control it with disruption **budgets** that limit how many nodes can be disrupted at once and at which times, and protect sensitive pods with the annotation `karpenter.sh/do-not-disrupt` and with PodDisruptionBudgets. A node expiry setting forces regular replacement, which keeps images fresh and finds pods that do not survive a move.

## Pod settings that decide the result

Karpenter can only pack well when pods describe themselves honestly. Accurate requests, topology spread constraints and sensible node selectors matter more than any Karpenter option. A pod with a huge request that fits only a big instance will force an expensive node. A workload without a PodDisruptionBudget can be moved all at once.

## Cost controls

Set a CPU or memory limit on each NodePool so a runaway deployment cannot buy an unlimited fleet. Tag nodes with team and environment so the bill can be split. Watch the share of spot, the average node utilization and the number of consolidation events. Review them with your finance practice, since the saving is only real when it shows in the invoice.

```diagram
title: Karpenter and node autoscaling for cost
node: p | Pending pods | 0 | 1 | Requests and constraints. | Inflated requests. | queue
node: k | Karpenter | 1 | 1 | Picks and launches nodes. | Pool too narrow. | process
node: n | Nodes | 2 | 0 | Spot and on demand. | Spot reclaimed. | service
node: c | Consolidation | 2 | 2 | Repacks and removes nodes. | Disrupts unprotected pods. | security
edge: p | k
edge: k | n
edge: k | c
```

## Incident: Consolidation during the nightly batch

> **Incident:** Consolidation replaced nodes while a long batch ran, and the job restarted from the beginning.

```console
$ kubectl get events -A --field-selector reason=DisruptionTerminating | tail -1
default   2m   Normal   DisruptionTerminating   node/ip-10-0-3-17   Disrupting Node: Underutilized
(this is a simulated illustration, not a real incident)
```

The batch pods had no disruption protection. The team added the do not disrupt annotation to long jobs, a disruption budget that blocks consolidation during the batch window, and checkpointing so a restart resumes instead of starting over.

## Common mistakes

- Allowing only one instance type for spot
- Running stateful pods on spot without a plan
- No limit on the NodePool
- Image alias set to latest in production
- Consolidation without disruption budgets

```quiz
Q: What does Karpenter use to choose a node?
+ The requests and constraints of pending pods
- A fixed node group list :: That is the Cluster Autoscaler model.
- The node name :: No.
- The cluster age :: No.
> It launches a node that fits the pods.

Q: What is an EC2NodeClass?
+ AWS specific settings for how nodes are built
- A pod class :: No.
- A storage class :: No.
- A network policy :: No.
> It holds image, subnets and security groups.

Q: Why allow many instance types for spot?
+ There is more chance of finding capacity
- Spot is free :: No.
- It speeds up pods :: Not directly.
- It removes interruptions :: It does not.
> Diversification reduces interruption risk.

Q: How do you protect a long job from consolidation?
+ Use the do-not-disrupt annotation and disruption budgets
- Add more replicas :: Does not protect it.
- Lower the limits :: No.
- Delete the NodePool :: No.
> Consolidation moves pods unless told not to.
```

```cards
Karpenter :: Provisions and consolidates nodes from pod needs
NodePool :: Rules for the nodes that may be created
EC2NodeClass :: AWS settings for building nodes
Consolidation :: Repacking pods to remove or replace nodes
do-not-disrupt :: Annotation that blocks voluntary node disruption
```
