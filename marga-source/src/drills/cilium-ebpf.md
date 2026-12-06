## Everything fails after default deny
level: junior
A namespace was switched to default deny and every service call now fails.

```text
$ hubble observe --namespace shop --verdict DROPPED --last 2
shop/web -> kube-system/coredns UDP 53 Policy denied DROPPED
```
? What is the most likely missing rule?
+ Allow DNS traffic from the pods to the cluster DNS service
- Allow all egress to the internet
- Delete the policy for the database
why: Pods cannot resolve names without DNS, so every lookup fails first..

## Timeouts from one namespace only
level: junior
Requests from the orders namespace to the database time out, other namespaces work.

```text
$ hubble observe --namespace orders --verdict DROPPED
orders/worker -> data/pg TCP 5432 Policy denied DROPPED
```
? What should you check?
+ The labels on the database pods and the policy that selects them
- The size of the node disks
- The cluster name
why: A label change can make the identity differ from what the rule expects..

## Agent not ready on three nodes
level: mid
After an upgrade three nodes have no pod networking.

```text
$ cilium status
DaemonSet cilium Desired: 12, Ready: 9/12
$ uname -r
4.19.0-old
```
? What is the likely cause and next step?
+ The kernel is too old for a feature the new version needs, so roll back and upgrade the node image first
- Network cables are loose
- The pods need more memory
why: The upgrade notes list kernel requirements, and a canary pool would have shown this..

## A shell in a production pod
level: mid
Tetragon shows a shell started inside a web pod.

```text
$ tetra getevents -o compact --pods web-6f
process shop/web-6f /bin/sh -c "curl http://203.0.113.9/x | sh"
```
? What do you do first?
+ Isolate the pod, capture evidence, rotate its credentials and then investigate the image
- Restart the pod and move on
- Delete the alert rule
why: Contain and preserve evidence before you clean up, and treat credentials as exposed..

## Memory doubled after the mesh rollout
level: senior
Cluster memory use doubled after adding a sidecar mesh to get encryption.

```text
$ kubectl top pod -A | sort -k4 -n | tail -3
istio-proxy 180Mi 180Mi 175Mi
```
? Which change addresses the cost and the need?
+ Use node level encryption such as WireGuard and keep proxies only where layer 7 features are needed
- Add more nodes
- Remove encryption
why: Encryption alone does not need a proxy in every pod..
