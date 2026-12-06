---
title: Hubble: flows and network observability
minutes: 12
summary: Use Hubble to see which workloads talk to which, why packets were dropped, and how to turn flows into metrics and a service map.
---

Most network problems are hard because you cannot see them. Hubble reads the flow events that Cilium already produces and shows them with the workload identity attached, so a drop has a reason.

## What you will learn

- Flows, verdicts and identities
- The hubble CLI and the UI
- Metrics and dashboards from flows
- Finding drops and slow DNS
- What flows can and cannot show

## What a flow is

A flow records one connection event: source and destination identity, ports, protocol, and a **verdict** such as forwarded, dropped or denied by policy. Because flows carry labels and namespaces, you read them in Kubernetes terms, not as bare addresses.

## Asking questions with the CLI

```bash
hubble observe --namespace shop --follow
hubble observe --verdict DROPPED --from-pod shop/web
hubble observe --protocol dns --to-fqdn "*.example.com"
```

Filter by namespace, pod, port, protocol or verdict. For incidents, start with drops, then widen to the traffic around them.

## The service map and metrics

**Hubble UI** draws a service map from live flows. **Hubble metrics** export counts for flows, drops, DNS queries and HTTP requests to Prometheus, so you can alert on a rising drop rate or on DNS failures. Keep label cardinality under control, because labels such as pod names multiply series.

## Limits

Flows show that a connection was attempted and what the datapath decided. They do not show application errors inside an encrypted payload, and the buffer on each node holds only recent flows. Export flows to storage if you need history.

```diagram
title: From a packet to a decision you can read
node: pkt | Packet | 0 | 1 | Enters the datapath. | Lost if not recorded. | service
node: dp | eBPF datapath | 1 | 1 | Verdict decided. | Verdict may be drop. | process
node: ring | Flow buffer | 2 | 1 | Recent events. | Small buffer loses old flows. | store
node: ui | CLI and UI | 3 | 1 | Filtered view. | Wrong filter hides the cause. | service
edge: pkt | dp
edge: dp | ring
edge: ring | ui
```

## Incident: Timeouts for one namespace

> **Incident:** One namespace had timeouts while others were healthy, and application logs showed nothing.

```console
$ hubble observe --namespace orders --verdict DROPPED --last 2
orders/worker-9c -> data/pg-0 TCP 5432 Policy denied DROPPED
orders/worker-9c -> data/pg-0 TCP 5432 Policy denied DROPPED
(this is a simulated illustration, not a real incident)
```

A team chased a database client for hours because requests from one namespace timed out. A single Hubble command filtered by that namespace and the DROPPED verdict. It showed a policy denial on port 5432 after a label change on the database pods. They fixed the label, and the timeouts stopped.

## Common mistakes

- Reading application logs first for a network symptom
- Exporting metrics with a label for every pod name
- Expecting old flows to still be in the buffer
- Assuming flows show payload contents

```quiz
Q: What does a Hubble verdict tell you?
+ What the datapath decided, such as forwarded or dropped
- The application error :: No.
- The pod CPU :: No.
- The image tag :: No.
> Verdicts record the datapath decision for each flow.

Q: What is a good first filter for a network incident?
+ The namespace and the DROPPED verdict
- The image name :: No.
- The node uptime :: No.
- The Git branch :: No.
> Drops with identities point straight at policy problems.

Q: Why watch label cardinality in Hubble metrics?
+ Per pod labels create too many series
- Labels are not allowed :: No.
- Metrics are free :: No.
- Prometheus ignores labels :: No.
> Each distinct label value creates new series and cost.

Q: What is a limit of flow data?
+ It does not show encrypted payload contents
- It shows every payload :: No.
- It never drops :: No.
- It stores flows forever :: No.
> Flows show metadata, not application content.
```

```cards
Flow :: One recorded connection event
Verdict :: The datapath decision for a flow
Hubble UI :: A service map from live flows
Hubble metrics :: Flow counts exported to Prometheus
```
