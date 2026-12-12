---
title: High availability with embedded etcd
minutes: 13
summary: Build a three server K3s cluster, understand quorum, the join token and the fixed registration address that agents use.
---

One server is a single point of failure. A three server cluster with embedded etcd survives the loss of any one server and keeps working. It needs a few decisions that are easy to get wrong, mainly the first server, the token and what agents connect to.

## What you will learn

- Why three servers and not two
- Starting the first server with cluster-init
- Joining servers and agents
- A fixed registration address
- What happens when quorum is lost

## Quorum decides survival

etcd needs a majority of members to accept writes. With three servers, one can fail. With two servers, losing one leaves no majority, so two is not more resilient than one. Use an odd number: three, or five if you need to survive two failures.

## Start the first server

Use `--cluster-init` so K3s sets up embedded etcd instead of SQLite. Set the token yourself so later nodes can join with the same value.

```bash
curl -sfL https://get.k3s.io | K3S_TOKEN=change-me sh -s - server --cluster-init
```

On the other two servers, point at the first and use the same token:

```bash
curl -sfL https://get.k3s.io | K3S_TOKEN=change-me sh -s - server --server https://10.0.0.11:6443
```

## Agents join a fixed address

Agents connect to the API with `K3S_URL` and the token. If you point agents at one server and that server dies, they lose their way in. Put a stable address in front of the servers, such as a virtual IP, a load balancer or a DNS name that lists all three, and also set it as a TLS SAN with `--tls-san` so certificates are valid for it.

```bash
curl -sfL https://get.k3s.io | K3S_URL=https://k3s.example.internal:6443 K3S_TOKEN=change-me sh -
```

## Losing quorum

If two of three servers are down, the API stops accepting writes. Running pods keep running, but you cannot change anything. Recover by bringing a server back, or if the data is lost, by restoring from a snapshot with a cluster reset on one server. Practise this before it happens, because the commands are unfamiliar under pressure.

## Keep etcd healthy

Embedded etcd is sensitive to slow disks and network latency between servers. Put servers on fast local storage and keep them on a low latency network. Servers spread across distant sites will see leader changes and timeouts.

```diagram
title: High availability with embedded etcd
node: a | Server one | 0 | 0 | cluster-init. | Wrong datastore. | service
node: b | Servers two and three | 1 | 0 | Join with token. | Token differs. | service
node: f | Fixed address | 2 | 0 | Stable entry. | Single server. | security
node: g | Agents | 3 | 0 | Join the cluster. | Lost path. | service
edge: a | b
edge: b | f
edge: f | g
```

## Incident: Agents that could not reach the API

> **Incident:** One server failed and every agent went NotReady.

```console
$ kubectl get nodes
agent-1 NotReady
agent-2 NotReady
(this is a simulated illustration, not a real incident)
(this is a simulated illustration, not a real incident)
```

The agents had been installed pointing at the IP of the first server. When it failed they had no other address to try. The fix was a load balanced DNS name in front of all three servers, registered as a TLS SAN, and a reinstall of the agents to use it.

## Common mistakes

- Running two servers and expecting resilience.
- Pointing agents at one server instead of a stable address.
- Forgetting --tls-san so the shared name fails certificate checks.
- Using different tokens on different servers.
- Spreading etcd members across high latency links.

```quiz
Q: Why is a two server control plane no more resilient than one?
+ Losing either server leaves no majority, so writes stop
- Two servers cannot be installed :: They can be installed, they just do not add resilience.
- etcd needs exactly one member :: etcd works with several members and needs a majority.
- Two servers use twice the memory for no reason :: Memory is not the problem, quorum is.
> etcd needs a majority, and one of two is not a majority.

Q: What does --cluster-init do?
+ Starts the first server with embedded etcd so more servers can join
- Deletes all pods :: It does not delete workloads.
- Switches the cluster to SQLite :: It does the opposite and uses etcd.
- Installs the agent :: The agent is a separate mode.
> It chooses the datastore that supports high availability.

Q: Why put a stable address in front of the servers?
+ Agents keep a working path to the API when one server fails
- It makes pods start faster :: Pod start time is unrelated.
- It is required for SQLite :: SQLite does not need it and is not used here.
- It removes the need for a token :: The token is still required to join.
> A single server address is a single point of failure for agents.

Q: Two of three servers are down. What is true?
+ The API cannot accept changes, though running pods usually continue
- All pods are deleted at once :: Existing pods keep running on their nodes.
- The cluster heals itself in seconds :: Quorum must be restored by bringing servers back or restoring.
- Only the metrics server stops :: Writes to the whole API stop.
> Without quorum the control plane is read only or unavailable.
```

```cards
How many servers for high availability? :: Three, an odd number for quorum
Which flag starts embedded etcd? :: --cluster-init
What do agents need to join? :: K3S_URL and K3S_TOKEN
Why --tls-san? :: So the shared name appears in the API certificate
```
