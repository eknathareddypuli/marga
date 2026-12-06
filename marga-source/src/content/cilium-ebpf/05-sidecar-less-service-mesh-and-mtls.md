---
title: Sidecar-less service mesh and mutual TLS
minutes: 12
summary: Compare per node mesh data planes with sidecars, set up encryption between pods with WireGuard or mutual authentication, and know the trade-offs.
---

A classic service mesh puts a proxy sidecar next to every pod. That gives encryption, identity and traffic control, and also costs memory, CPU and operational work. Per node designs share that work.

## What you will learn

- Sidecars and their costs
- Per node proxies and the shared fate trade-off
- Encryption with WireGuard or IPsec
- Mutual authentication with workload identity
- Choosing between meshes

## The sidecar cost

A sidecar runs a full proxy in every pod. With thousands of pods that is thousands of proxies to run, update and debug. A sidecar must start before the application and stop after it, which complicates rollouts and jobs.

## Per node designs

In a per node design one proxy or datapath serves all pods on a node. Cilium does layer 3 and 4 work in eBPF and uses a per node Envoy for layer 7 features. Istio ambient mode uses a per node component for secure transport and an optional waypoint proxy for layer 7. Memory falls, but pods on a node share the proxy, so a noisy tenant or a proxy fault touches more workloads.

## Encryption in transit

Cilium can encrypt pod to pod traffic between nodes with **WireGuard** or IPsec. This needs no change to applications and gives encryption for all traffic, but it does not tell the receiver which workload sent it.

## Identity

**Mutual authentication** checks the identity of both sides using workload identities issued by a system such as SPIFFE, then allows the connection. Combine it with policy so that "api may call db" is enforced on verified identity. Check the maturity of this feature in your version before you depend on it.

```diagram
title: Sidecar and per node data planes
node: app | Application pod | 0 | 1 | Sends plain traffic. | Unprotected inside the node. | service
node: node | Node datapath | 1 | 1 | Encrypts and checks. | Shared by all pods. | process
node: wire | Encrypted link | 2 | 1 | WireGuard tunnel. | Key problems cut traffic. | store
node: peer | Peer node | 3 | 1 | Decrypts and delivers. | Version mismatch fails. | service
edge: app | node
edge: node | wire
edge: wire | peer
```

## Incident: Sidecars heavier than the apps

> **Incident:** Memory use doubled after the mesh rollout and deployments slowed.

```console
$ kubectl -n kube-system exec ds/cilium -- cilium status | grep Encryption
Encryption:   Wireguard   [NodeEncryption: Disabled, cilium_wg0 (Pubkey abc..., Port 51871)]
(this is a simulated illustration, not a real incident)
```

A platform added a sidecar mesh and found that proxies used more memory than the services they fronted. Every rollout had to restart sidecars too, and short batch jobs hung because the sidecar kept running after the job finished. The team moved encryption to WireGuard on the nodes, kept layer 7 proxies for the few services that needed them, and cut cluster memory use sharply.

## Common mistakes

- Adding a sidecar mesh only to get encryption
- Forgetting that per node proxies share fate across pods
- Depending on a beta feature without testing its failure modes
- Assuming node encryption proves which workload sent a request

```quiz
Q: What is a main cost of sidecars?
+ A proxy in every pod to run and update
- They stop encryption :: No.
- They remove policy :: No.
- They need no memory :: No.
> Each pod pays proxy CPU and memory and complicates rollouts.

Q: What does WireGuard give you?
+ Encryption between nodes without app changes
- Layer 7 routing :: No.
- Workload identity :: No.
- Image scanning :: No.
> It encrypts traffic on the wire but does not identify the sender workload.

Q: What is the risk of a per node proxy?
+ Pods on the node share its fate
- Pods lose their IPs :: No.
- Policy is disabled :: No.
- It needs a sidecar :: No.
> One proxy serves many pods, so a fault touches them all.

Q: What does mutual authentication add?
+ Verified identity for both sides of a connection
- Faster DNS :: No.
- A bigger cache :: No.
- More replicas :: No.
> Both ends prove who they are before traffic is allowed.
```

```cards
Sidecar :: A proxy container in each pod
Waypoint proxy :: Optional layer 7 proxy in ambient mode
WireGuard :: Kernel level encrypted tunnel
SPIFFE :: A standard for workload identity
```
