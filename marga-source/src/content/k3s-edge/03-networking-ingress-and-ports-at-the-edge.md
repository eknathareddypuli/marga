---
title: Networking, ingress and ports at the edge
minutes: 12
summary: Know the default pod network, the bundled ingress and load balancer, and the ports that must be open between nodes.
---

Most K3s outages at the edge are network problems, not Kubernetes problems. A closed firewall port or a clash with another service on the node can look like a broken cluster. The defaults are sensible but you must know them.

## What you will learn

- The default CNI and its port
- Traefik and the service load balancer
- Ports between nodes
- Replacing bundled components
- Checking connectivity quickly

## Flannel by default

K3s starts with Flannel using VXLAN, which wraps pod traffic in UDP packets on port 8472 between nodes. If that port is blocked, pods on different nodes cannot talk even though every node shows Ready. K3s also supports other options such as the WireGuard backend for encrypted traffic, or you can disable Flannel and install Cilium or Calico.

## Ports to allow

Between nodes, allow these at minimum:

- **6443 TCP**: agents and clients to the API server.
- **8472 UDP**: Flannel VXLAN between all nodes.
- **10250 TCP**: the kubelet, used for logs and exec.
- **2379 and 2380 TCP**: etcd between servers when using embedded etcd.

A cloud security group or a site firewall that blocks these is the most common cause of a cluster that half works.

## Traefik and the service load balancer

The bundled Traefik controller receives HTTP traffic. A `LoadBalancer` Service gets an address from the built in service load balancer, which uses host ports on the nodes. That means port 80 or 443 on a node may already be taken. If you run your own ingress, disable Traefik with `--disable traefik`.

## Check from the inside

Test in this order: node to node reachability, then the API port, then a pod to pod ping across two nodes, then a Service by name.

```bash
sudo ss -ulpn | grep 8472
kubectl run t --rm -it --image=busybox --restart=Never -- wget -qO- http://my-svc.default
```

Finding the broken layer first saves hours of reading pod logs.

```diagram
title: Networking, ingress and ports at the edge
node: f | Firewall | 0 | 0 | Ports open. | Blocked VXLAN. | security
node: c | Flannel | 1 | 0 | Pod network. | Cross node loss. | service
node: i | Traefik | 2 | 0 | Ingress. | Port clash. | service
node: s | Service | 3 | 0 | Stable name. | No endpoints. | service
edge: f | c
edge: c | i
edge: i | s
```

## Incident: Pods on different nodes could not talk

> **Incident:** All nodes were Ready but a web pod on node A could not reach a database pod on node B.

```console
$ kubectl exec web-0 -- nc -zv db 5432
nc: db (10.42.2.9:5432): Connection timed out
(this is a simulated illustration, not a real incident)
(this is a simulated illustration, not a real incident)
```

The site firewall allowed 6443 and 10250 but blocked 8472 UDP, so VXLAN packets were dropped. Opening the port restored pod networking. A pod to pod ping across nodes is now part of the install checklist.

## Common mistakes

- Blocking UDP 8472 and assuming Ready means the network works.
- Binding port 80 on the node while Traefik already holds it.
- Opening ports only to the API and forgetting the kubelet.
- Skipping a cross node test after install.
- Disabling Flannel without installing another CNI.

```quiz
Q: Nodes are Ready but pods on different nodes cannot talk. What is the likely cause?
+ The VXLAN port 8472 UDP is blocked between nodes
- The etcd database is corrupt :: A corrupt etcd would affect the API, not just pod traffic.
- The kubeconfig is missing :: A missing kubeconfig affects kubectl, not pod networking.
- The metrics server is disabled :: Metrics do not carry pod traffic.
> Ready reflects the kubelet and API, not the pod network.

Q: What is port 10250 used for?
+ The kubelet, which serves logs and exec requests
- The etcd client :: etcd uses 2379.
- The Flannel tunnel :: Flannel VXLAN uses 8472 UDP.
- The Traefik dashboard :: 10250 is the kubelet port.
> Blocked kubelet ports break logs and exec.

Q: Why might port 80 on a K3s node already be taken?
+ The service load balancer and Traefik use host ports
- Kubernetes reserves 80 for etcd :: etcd does not use port 80.
- Containerd always binds 80 :: Containerd does not bind web ports.
- Ports are random on each boot :: They are set by the Services and controller.
> Bundled components can claim ports on the node.

Q: What is a good first network test after install?
+ A pod to pod connection across two different nodes
- Reboot every node :: A reboot does not test the network.
- Delete CoreDNS :: That would break name resolution.
- Check the kubeconfig owner :: Ownership does not test connectivity.
> Cross node traffic exercises the CNI and firewall together.
```

```cards
Flannel VXLAN port? :: 8472 UDP
Kubelet port? :: 10250 TCP
API server port? :: 6443 TCP
How to drop the bundled ingress? :: --disable traefik
```
