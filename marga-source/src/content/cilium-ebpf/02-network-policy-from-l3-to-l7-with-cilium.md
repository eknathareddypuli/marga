---
title: Network policy from layer 3 to layer 7 with Cilium
minutes: 13
summary: Write CiliumNetworkPolicy rules for ports, DNS names and HTTP methods, and roll out default deny without cutting off traffic you need.
---

Standard Kubernetes NetworkPolicy works at layers 3 and 4. CiliumNetworkPolicy adds names and application protocols, so you can say which domains a pod may reach and which HTTP calls it may make.

## What you will learn

- Default deny and identity based allow rules
- Egress rules by DNS name with toFQDNs
- Layer 7 rules for HTTP
- Audit mode and safe rollout
- Cluster wide policy

## Start from default deny

A policy that selects pods and lists no allowed traffic denies everything else for those pods. Apply this per namespace, then add rules for what must work: traffic from the front end, health checks, and DNS.

```yaml
apiVersion: cilium.io/v2
kind: CiliumNetworkPolicy
metadata: { name: api-ingress, namespace: shop }
spec:
  endpointSelector: { matchLabels: { app: api } }
  ingress:
    - fromEndpoints: [{ matchLabels: { app: web } }]
      toPorts: [{ ports: [{ port: "8080", protocol: TCP }] }]
```

## Names for egress

Remote services change IP addresses, so rules by address break. **toFQDNs** lets you allow a name such as `api.payments.example`. Cilium watches DNS answers and allows the addresses it saw. The pod must be allowed to reach DNS, and the DNS rule must let Cilium see the answers.

## Layer 7 rules

For HTTP you can allow a method and path. Cilium sends that traffic through an Envoy proxy that checks each request. This gives finer control, for example allowing GET on `/health` only, but it adds a hop. Use it where the risk is high, not everywhere.

## Roll out safely

Switch a namespace to **audit mode** or watch drops in Hubble before you enforce. Write the allow rules from real flows, enforce one namespace, and keep a rollback ready. **CiliumClusterwideNetworkPolicy** applies rules across namespaces, for example allowing DNS everywhere.

```diagram
title: Policy checks from identity to request
node: src | Source identity | 0 | 1 | Labels decide. | Wrong labels block. | service
node: l4 | Port check | 1 | 1 | Layer 3 and 4. | Missing port drops. | process
node: l7 | HTTP check | 2 | 1 | Method and path. | Adds latency. | process
node: dst | Destination pod | 3 | 1 | Receives allowed calls. | Unreachable if denied. | service
edge: src | l4
edge: l4 | l7
edge: l7 | dst
```

## Incident: Default deny without DNS

> **Incident:** After deny was applied, every service call failed with name resolution errors.

```console
$ hubble observe --namespace shop --verdict DROPPED --last 3
shop/web-7d9 -> kube-system/coredns-5c6 UDP 53 Policy denied DROPPED
shop/web-7d9 -> kube-system/coredns-5c6 UDP 53 Policy denied DROPPED
shop/api-4fb -> kube-system/coredns-5c6 UDP 53 Policy denied DROPPED
(this is a simulated illustration, not a real incident)
```

A team enforced default deny in a production namespace. Pods could not reach the cluster DNS service, so every outbound call failed at name lookup. Hubble showed dropped traffic to port 53. They added a cluster wide rule that allowed DNS from all pods, then enforced the namespace again and watched the drops fall to zero.

## Common mistakes

- Enforcing default deny before allowing DNS
- Writing rules by pod IP address
- Using layer 7 rules everywhere and paying the proxy cost
- Skipping audit mode in production

```quiz
Q: What does a policy with no allowed traffic do?
+ Denies all other traffic for the selected pods
- Allows everything :: No.
- Deletes the pods :: No.
- Only blocks DNS :: No.
> A selected pod with no allow rules has everything else denied.

Q: What does toFQDNs allow?
+ Egress to a DNS name by tracking its answers
- Ingress by host name only :: No.
- Pod names :: No.
- Node labels :: No.
> Cilium watches DNS answers and allows the addresses it saw.

Q: What is the cost of layer 7 rules?
+ Traffic goes through a proxy, adding a hop
- They are free :: No.
- They need no Envoy :: No.
- They stop DNS :: No.
> Method and path checks need a proxy to read each request.

Q: How do you enforce policy safely?
+ Watch drops in Hubble or use audit mode first
- Apply it everywhere at once :: No.
- Skip testing :: No.
- Delete old policy :: No.
> Real flows show what you must allow before you enforce.
```

```cards
CiliumNetworkPolicy :: Cilium policy with names and layer 7 rules
toFQDNs :: Egress rule by DNS name
Audit mode :: Report what would be denied without blocking
Clusterwide policy :: A policy that applies across namespaces
```
