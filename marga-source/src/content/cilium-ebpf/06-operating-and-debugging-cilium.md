---
title: Operating and debugging Cilium
minutes: 13
summary: Check Cilium health, run the connectivity test, read drops and maps, upgrade safely and recognise the most common failures.
---

Cilium is a core part of the network, so you must know how to check it, test it and upgrade it. Good habits find most problems in minutes.

## What you will learn

- Health checks with cilium status
- The connectivity test
- Reading drops, endpoints and maps
- Upgrades and rollbacks
- Common failures and their causes

## Check health first

```bash
cilium status --wait
kubectl -n kube-system get pods -l k8s-app=cilium
cilium config view | head
```

`cilium status` shows the agent, operator, Hubble and the datapath mode. Look for errors, a mismatched version, or nodes where the agent is not ready.

## Test the whole path

```bash
cilium connectivity test
```

This deploys test workloads and checks pod to pod, pod to service, policy and DNS paths. Run it after installs and upgrades, in a test namespace.

## Dig into one node

```bash
kubectl -n kube-system exec ds/cilium -- cilium endpoint list
kubectl -n kube-system exec ds/cilium -- cilium monitor --type drop
kubectl -n kube-system exec ds/cilium -- cilium bpf lb list
```

The endpoint list shows each pod with its identity and policy state. The monitor shows drops with reasons. The BPF commands list load balancer and connection tracking maps. If a map is full, entries are dropped, so size maps for your scale.

## Upgrades

Upgrade one minor version at a time, run the pre-flight check from the guide, and upgrade a canary pool first. Keep the old Helm values and chart version so you can roll back. Read the upgrade notes for removed options.

```diagram
title: Debugging order for Cilium
node: st | Status | 0 | 1 | Agent and operator. | Hidden node faults. | process
node: ct | Connectivity test | 1 | 1 | End to end checks. | Needs test namespace. | process
node: hb | Hubble drops | 2 | 1 | Verdicts and reasons. | Short history. | service
node: bpf | Maps and endpoints | 3 | 1 | Per node detail. | Full maps drop. | store
edge: st | ct
edge: ct | hb
edge: hb | bpf
```

## Incident: Nodes without connectivity after an upgrade

> **Incident:** After a minor upgrade a group of nodes lost pod networking.

```console
$ cilium status
Cilium:             1 errors, 2 warnings
DaemonSet cilium    Desired: 12, Ready: 9/12, Unavailable: 3/12
(this is a simulated illustration, not a real incident)
```

A team upgraded Cilium across all node pools in one change. On nodes with an older kernel the agent could not load a program that the new version required, and pods there lost connectivity. They rolled back with the saved chart version, read the upgrade notes, upgraded the kernel image on a canary pool first, ran the connectivity test, and then moved the rest.

## Common mistakes

- Upgrading every node pool in one change
- Skipping the pre-flight check and the upgrade notes
- Leaving BPF maps at defaults on very large clusters
- Running the connectivity test in a production namespace

```quiz
Q: What is the first command for Cilium health?
+ cilium status
- rm -rf :: No.
- kubectl delete node :: No.
- docker prune :: No.
> Status shows agent, operator and datapath health at once.

Q: What does the connectivity test do?
+ Deploys test workloads and checks pod, service, policy and DNS paths
- Upgrades Cilium :: No.
- Deletes policies :: No.
- Encrypts disks :: No.
> It exercises the main traffic paths end to end.

Q: Why can a full BPF map matter?
+ Entries are dropped and traffic fails
- It speeds up lookups :: No.
- It improves logs :: No.
- It changes the kernel :: No.
> Map capacity limits how many connections or services are tracked.

Q: How should you upgrade?
+ One minor version at a time, canary pool first
- All pools at once :: No.
- Skip two versions :: No.
- Without a rollback plan :: No.
> A small first step finds problems before they spread.
```

```cards
cilium status :: First health check
cilium connectivity test :: End to end test of the data paths
cilium monitor :: Live view of drops and events on a node
Pre-flight check :: Validation before an upgrade
```
