---
title: What K3s is and how it differs
minutes: 12
summary: See what the single K3s binary bundles, what it leaves out, and why a small footprint changes how you run a cluster.
---

K3s is a certified Kubernetes distribution packaged as one binary of roughly 70 MB. It is not a toy. The API is the same, so your manifests and kubectl skills carry over. What changes is what is bundled, what is removed and what defaults are chosen for small machines.

## What you will learn

- What is inside the K3s binary
- Servers, agents and the datastore choices
- Defaults you get without asking
- What is removed compared with upstream
- When K3s is the wrong choice

## One binary, two roles

A **server** node runs the control plane and can also run workloads. An **agent** node only runs workloads. Both are the same `k3s` binary started in a different mode. The install script sets up a systemd service and writes the kubeconfig to `/etc/rancher/k3s/k3s.yaml`.

```bash
curl -sfL https://get.k3s.io | sh -
sudo k3s kubectl get nodes
```

Inside the binary are the API server, scheduler, controller manager, kubelet, kube-proxy and containerd, run as one process on the server.

## A lighter datastore

Upstream Kubernetes needs etcd. K3s defaults to **SQLite** through a layer called Kine, which is enough for one server and uses very little memory. For several servers you choose embedded etcd or an external SQL database such as PostgreSQL or MySQL. The choice decides whether you can have high availability, so make it before the cluster holds real data.

## Bundled extras

By default K3s also installs Flannel for pod networking, CoreDNS, the Traefik ingress controller, a small service load balancer, the metrics server and a local path storage provisioner. Each can be turned off with a `--disable` flag when you want your own. Knowing what is bundled stops surprises such as a port already in use on the node.

## What is left out

K3s removes in-tree cloud provider code, legacy and alpha features, and some storage drivers that small deployments rarely use. Most applications never notice. If you depend on an unusual storage driver or an alpha API, check before choosing K3s.

## When not to use it

K3s suits edge sites, labs, CI clusters and small production. For very large clusters or when your team already runs a managed service in the cloud, the managed service is usually less work. The main reason to pick K3s is a small, self-run footprint.

```diagram
title: What K3s is and how it differs
node: b | K3s binary | 0 | 0 | Server or agent. | Wrong mode. | service
node: d | Datastore | 1 | 0 | SQLite or etcd. | Chosen late. | store
node: x | Bundled extras | 2 | 0 | Flannel, Traefik. | Port clashes. | service
node: n | Workloads | 3 | 0 | Same manifests. | Unsupported driver. | service
edge: b | d
edge: d | x
edge: x | n
```

## Incident: The site that could not add a second server

> **Incident:** A store site ran on one K3s server with the default datastore.

```console
$ sudo journalctl -u k3s | tail -1
level=fatal msg="starting kubernetes: preparing server: init cluster datastore and https: cannot join: sqlite"
(this is a simulated illustration, not a real incident)
(this is a simulated illustration, not a real incident)
```

The cluster had started on SQLite, which cannot be joined by a second server. The fix was to rebuild with --cluster-init so embedded etcd is used, restoring workloads from stored manifests. The datastore should have been chosen before the first install.

## Common mistakes

- Choosing SQLite for a cluster that will later need three servers.
- Assuming Traefik is absent and binding port 80 on the node.
- Treating K3s as a different API from Kubernetes.
- Running a server node on hardware with too little memory for its workloads.
- Using an unusual storage driver without checking support.

```quiz
Q: What is the difference between a K3s server and an agent?
+ A server runs the control plane, an agent only runs workloads
- A server is a physical machine and an agent is virtual :: Both can be physical or virtual, the difference is the role.
- An agent runs the database and a server does not :: The datastore belongs to the server side.
- They are different programs from different vendors :: Both are the same k3s binary started in different modes.
> One binary starts in server or agent mode.

Q: Why should you choose the datastore before the cluster holds real data?
+ The default SQLite cannot be joined by more servers, so high availability needs embedded etcd or an external database from the start
- SQLite is encrypted and cannot be changed :: Encryption is not the reason, the limitation is about adding servers.
- Changing datastore is only possible on Tuesdays :: No such rule exists, it is a design constraint.
- Embedded etcd is slower than SQLite on all hardware :: Speed is not the issue, the limit is single server operation.
> Moving datastores later means a rebuild or migration.

Q: What do you do if the bundled Traefik clashes with your own ingress controller?
+ Start K3s with --disable traefik and install your own
- Delete the node :: Deleting the node is excessive and the clash returns on reinstall.
- Change the Kubernetes API version :: The API version is unrelated to the clash.
- Remove containerd :: Containerd runs every container, so removing it breaks the node.
> Bundled components can be disabled with flags.

Q: Which statement about K3s is correct?
+ It is certified Kubernetes, so standard manifests and kubectl work
- It uses a different API from Kubernetes :: The API is the same, which is why it is certified.
- It cannot run production workloads :: Many sites run it in production.
- It requires a cloud provider to start :: It runs on any Linux host without a cloud.
> Certification means the standard API behaviour is preserved.
```

```cards
What does the K3s default datastore use? :: SQLite through Kine on a single server
How do you disable a bundled component? :: With a --disable flag such as --disable traefik
Where is the kubeconfig written? :: /etc/rancher/k3s/k3s.yaml
Server or agent? :: Server runs the control plane, agent only runs workloads
```
