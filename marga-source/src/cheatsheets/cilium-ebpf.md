---
title: Cilium and eBPF
summary: Policy objects, Hubble filters, Tetragon actions and the first debugging commands.
module: cilium-ebpf
---

## Pieces and jobs

| Piece | Job |
|-------|-----|
| Cilium agent | Loads eBPF programs on each node |
| Operator | Cluster wide jobs such as address management |
| Hubble | Flow visibility with identity and verdict |
| Tetragon | Process, file and network events, with blocking |
| Envoy (per node) | Layer 7 policy and proxy features |

## Policy cheat

| Need | Use |
|------|-----|
| Allow by workload | fromEndpoints with labels |
| Allow an external name | toFQDNs |
| Limit HTTP calls | rules.http with method and path |
| Same rule everywhere | CiliumClusterwideNetworkPolicy |
| Learn before blocking | Audit mode and Hubble drops |

## Encryption and mesh

| Option | Gives | Does not give |
|--------|-------|---------------|
| WireGuard | Encrypted node to node traffic | Sender identity |
| Mutual authentication | Verified workload identity | A guarantee in every version |
| Sidecar mesh | Full layer 7 per pod | Low memory use |

## Handy commands

```bash
cilium status --wait
```

```bash
cilium connectivity test
```

```bash
hubble observe --namespace shop --verdict DROPPED --last 20
```

```bash
kubectl -n kube-system exec ds/cilium -- cilium endpoint list
```

```bash
kubectl -n kube-system exec ds/cilium -- cilium monitor --type drop
```

```bash
kubectl get ciliumnetworkpolicies -A
```

## Watch out for

- Enforcing default deny before allowing DNS
- Rules written against pod IP addresses
- Layer 7 rules everywhere, which adds a proxy hop
- Blocking actions in Tetragon before an observe period
- Upgrading every node pool in one change

> **Warning:** Apply default deny only after DNS and health check traffic are allowed, or applications lose name resolution at once.

> **Warning:** Replace kube-proxy on one node pool first. A kernel that is too old for a feature fails in ways that look like random packet loss.

> **Warning:** Enforcement mode in Tetragon can kill processes. Run in observe mode first and test every rule on a non-production node.

> **Warning:** A stopped Cilium agent leaves stale maps on the node. Alert on agent health, not only on pod status.
