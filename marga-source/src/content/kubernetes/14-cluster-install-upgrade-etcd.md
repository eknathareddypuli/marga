---
title: Building, upgrading and backing up a cluster
minutes: 18
summary: Bootstrap a cluster with kubeadm, upgrade it one minor version at a time, back up and restore etcd, and manage certificates and node maintenance.
---

Managed services hide this work, but exams, on-premises clusters and many incidents depend on it. If you understand how a cluster is built, upgraded and recovered, you can reason about any Kubernetes environment.

## What you will learn

- Node prerequisites and a `kubeadm` bootstrap
- The safe upgrade order for control plane and workers
- Backing up and restoring etcd
- Certificate expiry and node drain and maintenance

## Preparing nodes

Each node needs a container runtime, the kubelet, kubeadm and kubectl at compatible versions, swap disabled, the right kernel modules and sysctl settings, and unique hostnames and MAC addresses.

```console
$ sudo swapoff -a
$ sudo sed -i '/ swap / s/^/#/' /etc/fstab
$ printf 'overlay\nbr_netfilter\n' | sudo tee /etc/modules-load.d/k8s.conf
$ printf 'net.bridge.bridge-nf-call-iptables = 1\nnet.ipv4.ip_forward = 1\n' | sudo tee /etc/sysctl.d/k8s.conf
$ sudo sysctl --system
$ sudo apt-mark hold kubelet kubeadm kubectl
```

Holding the Kubernetes packages stops a routine `apt upgrade` from moving the cluster to a new version unannounced.

## Bootstrapping with kubeadm

```console
$ sudo kubeadm init --pod-network-cidr=10.244.0.0/16 --control-plane-endpoint=k8s-api.example.com
$ mkdir -p $HOME/.kube && sudo cp /etc/kubernetes/admin.conf $HOME/.kube/config
$ sudo chown "$(id -u):$(id -g)" $HOME/.kube/config
$ kubectl get nodes
$ kubectl apply -f cni-manifest.yaml
$ sudo kubeadm token create --print-join-command
$ sudo kubeadm join k8s-api.example.com:6443 --token abcdef.0123456789abcdef --discovery-token-ca-cert-hash sha256:1234
```

`kubeadm init` generates certificates, writes static Pod manifests for the API server, controller manager, scheduler and etcd into `/etc/kubernetes/manifests/`, and starts the kubelet. Nodes stay `NotReady` until a CNI plugin is installed. Use a stable DNS name or load balancer for the control-plane endpoint so you can add more control-plane nodes later.

## Upgrading

Kubernetes supports upgrading **one minor version at a time** (for example 1.35 to 1.36, never 1.35 to 1.37). Read the release notes and deprecation list first, check API versions your manifests use, and back up etcd before you start.

Order matters: the control plane first, then the workers, with components never newer than the API server.

```console
$ sudo apt-mark unhold kubeadm && sudo apt-get install -y kubeadm=1.36.7-1.1 && sudo apt-mark hold kubeadm
$ sudo kubeadm upgrade plan
$ sudo kubeadm upgrade apply v1.36.7
$ kubectl drain cp-1 --ignore-daemonsets --delete-emptydir-data
$ sudo apt-get install -y kubelet=1.36.7-1.1 kubectl=1.36.7-1.1
$ sudo systemctl daemon-reload && sudo systemctl restart kubelet
$ kubectl uncordon cp-1
```

On each worker: upgrade kubeadm, run `sudo kubeadm upgrade node`, drain the node, upgrade the kubelet, restart it and uncordon. Do one node at a time, and respect PodDisruptionBudgets so an application keeps enough replicas during the drain.

## Backing up etcd

etcd stores every object in the cluster. Losing it without a backup means losing the cluster's state.

```console
$ sudo ETCDCTL_API=3 etcdctl snapshot save /backup/etcd-$(date +%F).db \
    --endpoints=https://127.0.0.1:2379 \
    --cacert=/etc/kubernetes/pki/etcd/ca.crt \
    --cert=/etc/kubernetes/pki/etcd/server.crt \
    --key=/etc/kubernetes/pki/etcd/server.key
$ sudo ETCDCTL_API=3 etcdutl snapshot status /backup/etcd-2025-06-02.db -w table
```

Store snapshots off the node, encrypt them (they contain Secrets), and schedule them. A backup you have never restored is a hope, not a backup.

```console
$ sudo systemctl stop kubelet
$ sudo etcdutl snapshot restore /backup/etcd-2025-06-02.db --data-dir /var/lib/etcd-restore
$ sudo sed -i 's#/var/lib/etcd#/var/lib/etcd-restore#' /etc/kubernetes/manifests/etcd.yaml
$ sudo systemctl start kubelet
$ kubectl get nodes
```

The restore writes a new data directory, and you point the etcd static Pod at it.

## Certificates and maintenance

kubeadm certificates expire after a year unless renewed, and upgrades renew them. An expired certificate makes the API server unreachable.

```console
$ sudo kubeadm certs check-expiration
$ sudo kubeadm certs renew all
$ kubectl cordon worker-2
$ kubectl drain worker-2 --ignore-daemonsets --delete-emptydir-data --grace-period=60
$ kubectl uncordon worker-2
```

`cordon` stops new Pods landing on a node; `drain` also evicts the existing ones safely; `uncordon` returns it to service.

## How the parts fit together

The lesson in one picture: each box is a section of this lesson, in the order you meet it. Select a box to see what it does and the mistake that usually goes with it.

```diagram
title: How Building, upgrading and backing up a cluster fits together
node: n1 | Preparing nodes | 0 | 0 | Each node needs a container runtime, the kubelet, kubeadm and kubectl at compatible versions, swap disabled, the right kernel modules and sysctl settings, and unique... | Skipping minor versions during an upgrade. | process
node: n2 | Bootstrapping with kubeadm | 1 | 1 | kubeadm init generates certificates, writes static Pod manifests for the API server, controller manager, scheduler and etcd into /etc/kubernetes/manifests/, and starts... | Upgrading workers before the control plane. | process
node: n3 | Upgrading | 2 | 0 | Kubernetes supports upgrading one minor version at a time (for example 1.35 to 1.36, never 1.35 to 1.37). | No tested etcd restore procedure. | process
node: n4 | Backing up etcd | 3 | 1 | etcd stores every object in the cluster. | Draining without PodDisruptionBudgets for critical services. | process
node: n5 | Certificates and maintenance | 4 | 0 | kubeadm certificates expire after a year unless renewed, and upgrades renew them. | Ignoring certificate expiry dates. | security
edge: n1 | n2
edge: n2 | n3
edge: n3 | n4
edge: n4 | n5
```

## Incident: kubectl stops working one year after install

> **Incident:** On a Monday morning every `kubectl` command fails with `x509: certificate has expired or is not yet valid`. The cluster was built exactly a year ago and nobody upgraded it since.

The control-plane certificates expired. Workloads keep running, but nothing can be managed.

```console
$ sudo kubeadm certs check-expiration | head -6
$ sudo kubeadm certs renew all
$ sudo crictl ps | grep -E "kube-apiserver|etcd"
$ sudo cp /etc/kubernetes/admin.conf $HOME/.kube/config
$ kubectl get nodes
```

Renew the certificates, restart the static Pods (move their manifests out and back, or restart the kubelet), refresh the admin kubeconfig and verify. Add a calendar alert and a Prometheus rule on certificate expiry, and upgrade the cluster at least yearly.

## Common mistakes

- Skipping minor versions during an upgrade
- Upgrading workers before the control plane
- No tested etcd restore procedure
- Ignoring certificate expiry dates
- Draining without PodDisruptionBudgets for critical services

```quiz
Q: In which order should a kubeadm cluster be upgraded?
- Workers first, then control plane :: Upgrading workers first can leave them ahead of the control plane, which breaks version rules.
+ Control plane first, then workers one at a time
- All nodes at once :: Upgrading all nodes at once causes downtime and no rollback point.
- Only the workers :: Both the control plane and workers need an upgrade, not only workers.
> Node components must not be newer than the API server.

Q: How many minor versions can you skip when upgrading?
+ None, upgrade one minor version at a time
- Up to three :: Skipping a minor version is not supported by the upgrade process.
- Any number :: Three is not allowed, each minor version must be passed in order.
- Two :: Any number of skips would break component compatibility.
> Skipping minor versions is unsupported.

Q: Why encrypt etcd snapshots?
- To make restore faster :: Encryption does not change restore speed.
+ They contain every object in the cluster, including Secrets
- etcd requires it :: etcd does not demand encrypted snapshots, but they hold every Secret in clear unless protected.
- To reduce size :: Encryption does not reduce a snapshot's size.
> A stolen snapshot exposes cluster credentials and data.

Q: What does kubectl drain do?
- Deletes the node :: drain does not delete the node object, it only empties it.
+ Cordons the node and safely evicts its Pods
- Upgrades the kubelet :: Upgrading kubelet is a separate step that follows the drain.
- Restarts etcd :: It does not restart etcd, which is a control plane component.
> Draining prepares a node for maintenance.
```

```cards
Command to create a join command? :: kubeadm token create --print-join-command
Where are control-plane static Pod manifests? :: /etc/kubernetes/manifests
Command to check certificate expiry? :: kubeadm certs check-expiration
How to snapshot etcd? :: etcdctl snapshot save with the endpoint and the CA, cert and key
```
