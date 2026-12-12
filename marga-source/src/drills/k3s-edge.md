## The site that could not add a server
level: mid
A store started on the default datastore and now needs a second server.

```text
$ sudo journalctl -u k3s | tail -1
level=fatal msg="starting kubernetes: preparing server: init cluster datastore and https: cannot join: sqlite"
```
? What should have been chosen at install?
+ Embedded etcd with cluster-init, planned for three servers
- Keep SQLite and add servers later
- Use two servers and no quorum
why: SQLite cannot be joined, so high availability must be chosen at the start.

## Agents lost after one server died
level: mid
All agents pointed at one server address.

```text
$ kubectl get nodes
agent-1 NotReady
agent-2 NotReady
```
? What is the fix?
+ A stable registration address in front of all servers with a TLS SAN
- Add a fourth agent
- Reboot the agents nightly
why: Agents need one entry point that survives the loss of any single server, and its name must be in the server certificate.

## Ready nodes, dead network
level: mid
Pods on different nodes cannot connect and the firewall allows 6443 only.

```text
$ kubectl exec web-0 -- nc -zv db 5432
nc: db (10.42.2.9:5432): Connection timed out
```
? Which port is most likely blocked?
+ UDP 8472 for VXLAN
- TCP 22
- UDP 53 to the internet
why: The default overlay carries pod traffic between nodes over VXLAN on UDP 8472, so a firewall that blocks it breaks pod to pod links while nodes stay Ready.

## Restored cluster, empty database
level: senior
The restore from a snapshot brought back claims but no data.

```text
$ kubectl get pvc
NAME       STATUS   VOLUME   CAPACITY
data-db-0  Pending
```
? What was missing?
+ A separate backup of volume contents or replicated storage
- A newer etcd snapshot
- A second kubeconfig
why: An etcd snapshot holds cluster objects only, not the contents of volumes, so data needs its own backup or replicated storage.

## Pods restarted after an outage
level: senior
A day long outage ended and pods at a remote site restarted together.

```text
$ kubectl get pods -A | grep -c Terminating
42
```
? What reduces this?
+ Run a server on site or set longer tolerations for critical Pods
- Delete the nodes nightly
- Disable all probes
why: Eviction timers run on the control plane, so with servers far from the site a long link outage evicts every Pod at once.
