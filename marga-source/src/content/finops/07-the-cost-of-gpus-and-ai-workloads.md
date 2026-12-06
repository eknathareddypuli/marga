---
title: The cost of GPUs and AI workloads
minutes: 12
summary: Understand what drives GPU spend, find idle accelerators, choose between on demand, reserved and spot capacity, and attribute AI cost to teams.
---

GPUs are the most expensive resource many teams run. Because they cost the same whether busy or idle, the main lever is utilisation, and the second is how you buy the capacity.

## What you will learn

- Why GPU cost is different
- Measuring utilisation and memory use
- Idle time and how to find it
- Buying options: on demand, reserved and spot
- Allocating AI cost to teams

## What drives the bill

A GPU node is billed by the hour while it exists, not by the work done. The costs are the accelerator, the node, the storage for models and data, and the network for moving them. Training jobs are bursty and large. Inference runs all day, and its cost follows how many replicas stay up.

## Measure use

Track GPU utilisation and memory use per workload, for example with the DCGM exporter. High memory with low compute use suggests a small model on a large card. Low use everywhere suggests too many replicas or a long queue wait for work that never comes.

## Find idle capacity

Alert when a GPU node has been below a use threshold for a set time. Stop notebooks and finished training jobs automatically, with a time to live. Use a scheduler that packs jobs, and use partitioned or shared GPUs for small models where isolation is acceptable.

## Choose how to buy

**On demand** is flexible and the most expensive. **Reserved or committed** capacity is cheaper for steady inference. **Spot** is much cheaper for training that can checkpoint and resume, and wrong for latency sensitive serving unless you have a fallback.

## Allocate cost

Label every GPU workload with team, project and environment, and report cost per team. Without owners no one acts on idle capacity.

```diagram
title: Where GPU money goes
node: buy | Purchase option | 0 | 1 | On demand, reserved, spot. | Wrong mix. | process
node: node | GPU nodes | 1 | 1 | Billed per hour. | Idle but billed. | store
node: job | Workloads | 2 | 1 | Training and inference. | Low utilisation. | service
node: own | Team owner | 3 | 1 | Gets the report. | Unowned spend. | service
edge: buy | node
edge: node | job
edge: job | own
```

## Incident: Eight idle GPU nodes over a holiday

> **Incident:** A finished training run left large nodes running for two days.

```console
$ kubectl get nodes -l gpu=true --no-headers | wc -l
8
$ curl -s 'prometheus/api/v1/query?query=avg(DCGM_FI_DEV_GPU_UTIL)'
{"data":{"result":[{"value":[1733300000,"1.2"]}]}}
(this is a simulated illustration, not a real incident)
```

A team finished a training run on Friday and left the cluster up. Eight GPU nodes stayed idle through the weekend. Nobody was watching because the project had no budget alert and the nodes had no owner label. The bill for two idle days equalled a normal week. The team added an idle alert, a time to live on training jobs and a per project budget.

## Common mistakes

- Leaving GPU nodes running after a job ends
- Using on demand capacity for steady inference without a commitment
- Running latency sensitive serving only on spot nodes
- Not labelling GPU workloads with an owner

```quiz
Q: Why does idle GPU time matter so much?
+ It costs the same as busy time
- Idle GPUs are free :: No.
- They use no power :: No.
- They are cheaper :: No.
> Billing is by hour, not by work done.

Q: What suits spot GPUs?
+ Training that can checkpoint and resume
- Latency sensitive serving with no fallback :: No.
- Databases :: No.
- Domain names :: No.
> Spot can be reclaimed, so work must survive that.

Q: What does low utilisation with high memory suggest?
+ A small model on a large card
- A broken network :: No.
- A full disk :: No.
- A missing DNS record :: No.
> Memory is used while compute is idle.

Q: What lets you act on GPU spend?
+ Owner labels and budgets per team
- A bigger node :: No.
- More replicas :: No.
- A new logo :: No.
> People act on spend they own.
```

```cards
GPU utilisation :: How busy the accelerator is
Spot capacity :: Cheaper capacity that can be reclaimed
Committed use :: Discount for a steady commitment
Time to live :: Automatic stop after a set time
```
