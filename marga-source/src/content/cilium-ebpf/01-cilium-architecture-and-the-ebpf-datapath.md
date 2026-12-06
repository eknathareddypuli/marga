---
title: Cilium architecture and the eBPF datapath
minutes: 12
summary: Understand how Cilium uses eBPF programs in the kernel to route, filter and observe traffic, and what runs in the cluster to make that work.
---

Kubernetes needs a network plugin to give pods addresses and connect them. Cilium does this with eBPF, small programs that run inside the Linux kernel when a packet arrives. That changes how fast the network decides, and how much you can see.

## What you will learn

- What eBPF is and why it suits networking
- The parts of a Cilium install: agent, operator and CLI
- Identity based policy and the datapath
- Replacing kube-proxy with eBPF load balancing
- Kernel and mode requirements

## What eBPF gives the network

eBPF lets a verified program run at hooks in the kernel, such as when a packet leaves a pod or reaches a network device. The kernel checks the program for safety before it loads, so it cannot crash the host. For networking this means the decision is made once, in the kernel, without sending the packet through long chains of iptables rules.

## What runs in the cluster

The **Cilium agent** runs on every node as a DaemonSet. It watches the Kubernetes API, compiles and loads eBPF programs, and keeps maps (fast kernel tables) up to date. The **operator** handles cluster wide jobs such as IP address management. The **cilium CLI** installs and tests the setup.

## Identity instead of addresses

Pods come and go and their IP addresses change. Cilium gives each set of pods with the same labels a numeric **identity** and writes policy against it. A packet carries or maps to that identity, so a rule such as "frontend may call api" keeps working when pods are replaced.

## Replacing kube-proxy

Service load balancing is normally done by kube-proxy with iptables or IPVS. With **kube-proxy replacement** Cilium does it in eBPF, using hash maps for lookups. Lookups stay fast as services grow, and the same code can do direct server return and source IP preservation.

```diagram
title: Cilium agent and the kernel datapath
node: api | Kubernetes API | 0 | 1 | Pods, services, policy. | Slow API delays updates. | service
node: agent | Cilium agent | 1 | 1 | Compiles programs. | Agent down means stale maps. | process
node: maps | eBPF maps | 2 | 1 | Fast lookups. | Full maps drop entries. | store
node: pod | Pod traffic | 3 | 1 | Packets decided in kernel. | Bad policy drops. | service
edge: api | agent
edge: agent | maps
edge: maps | pod
```

## Requirements

Cilium needs a recent enough Linux kernel for the features you enable, and a supported mode for your cloud: overlay with VXLAN or Geneve, or native routing. Check the compatibility table in the documentation before choosing, and test on one node pool first.

## Incident: Slow service updates during rollouts

> **Incident:** Large rollouts left new endpoints without traffic for several seconds.

```console
$ kubectl -n kube-system exec ds/cilium -- cilium status --brief
OK
$ kubectl -n kube-system exec ds/cilium -- cilium status | grep KubeProxyReplacement
KubeProxyReplacement:   True   [eth0 10.0.0.12 (Direct Routing)]
(this is a simulated illustration, not a real incident)
```

A platform team ran thousands of services with kube-proxy in iptables mode. Every endpoint change rewrote long rule chains on every node, and during big rollouts the rule sync fell behind. Requests to new pods failed until the rules caught up. They enabled Cilium kube-proxy replacement on a canary node pool, confirmed service lookups stayed fast, and moved the other pools over one at a time.

## Common mistakes

- Enabling features that need a newer kernel than the nodes run
- Replacing kube-proxy on every node at once
- Treating identities as IP addresses when writing rules
- Ignoring agent health, since a stopped agent leaves stale maps

```quiz
Q: What does eBPF let Cilium do?
+ Run verified programs in the kernel to handle packets
- Replace the Linux kernel :: No.
- Run containers :: No.
- Store secrets :: No.
> Programs run at kernel hooks after a safety check, so decisions happen without long rule chains.

Q: What is a Cilium identity?
+ A number for pods that share the same labels
- A pod IP address :: No.
- A node name :: No.
- A user password :: No.
> Policy is written against identities so it survives pod replacement.

Q: What does kube-proxy replacement change?
+ Service load balancing runs in eBPF instead of iptables
- Pods stop getting IP addresses :: No.
- Ingress is removed :: No.
- Nodes stop needing a kernel :: No.
> Lookups use maps, which stay fast as services grow.

Q: How should you adopt kube-proxy replacement?
+ One node pool at a time, starting with a canary
- On every node at once :: No.
- Without checking kernel support :: No.
- Only in production :: No.
> A canary shows problems before they spread to everything.
```

```cards
eBPF :: Verified programs that run in the kernel
Cilium agent :: The per node DaemonSet that loads programs
Identity :: A number for pods with the same labels
Kube-proxy replacement :: Service load balancing done in eBPF
```
