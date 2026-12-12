## How is K3s different from upstream Kubernetes?
level: junior
It is certified Kubernetes packaged as one small binary with lighter defaults: SQLite or embedded etcd, containerd, Flannel, Traefik and a local storage provisioner. The API is the same, so manifests and kubectl work unchanged.

## How do you make K3s highly available?
level: mid
Three servers with embedded etcd, started with cluster-init and joined with a shared token, and a fixed registration address in front of them with a TLS SAN so agents survive a server loss. An odd number keeps quorum.

## A node is Ready but pods on other nodes cannot be reached. Where do you look?
level: mid
At the pod network. The usual cause is UDP 8472 blocked between nodes, so VXLAN fails. I test a pod to pod connection across nodes, then check firewalls, then the Flannel logs.

## What does a K3s snapshot not protect?
level: senior
Volume data. It stores the cluster objects only. Local path volumes live on one node, so important data needs replicated storage or its own backup, and I rehearse the restore.

## How do you run hundreds of sites that go offline?
level: senior
Make each site self sufficient with local images and a local control plane or long tolerations, update with a pull based tool in rings, and alert on a missing heartbeat instead of every disconnect.
