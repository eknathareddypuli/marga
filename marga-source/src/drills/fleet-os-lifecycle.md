## Every node rebooted together
level: mid
After a release day, many cluster nodes are NotReady at once.

```text
$ kubectl get nodes | grep -c NotReady
12
$ kubectl get ds -n kube-system | grep reboot
(no output)
```
? What is the right fix?
+ Add a reboot coordinator that allows one node at a time and put canary nodes on an earlier channel
- Turn off updates for ever
- Add more nodes only
- Reboot the control plane
why: Updates were applied everywhere at the same moment. A lock limits concurrency and canaries give early warning.

## No shell on the node
level: junior
A node has a network fault and SSH is refused.

```text
$ ssh ops@node-12
ssh: connect to host node-12 port 22: Connection refused
$ talosctl -n 10.20.5.12 dmesg | tail -1
eth0: link is not ready
```
? What is the correct approach?
+ Use the node's management API for logs and fix the machine configuration
- Install an SSH server
- Replace the whole cluster
- Ignore the node
why: Talos has no SSH by design. All access is through its API, and the configuration is the place to fix.

## Update stalled on a shop link
level: mid
Many shops show an update that has been installing for hours.

```text
SITE      VERSION        STATE
shop-0412 2.8.1 to 2.9.0 INSTALLING (stalled 6h)
shop-0415 2.8.1 to 2.9.0 INSTALLING (stalled 9h)
```
? What design change prevents half updated shops?
+ Download to a spare area, verify the hash, switch in one step and roll back if unhealthy
- Write files into the live system as they arrive
- Push updates harder from the centre
- Retry every second on every device
why: Atomic installs mean a dropped link leaves the shop on the old working version.

## The delivery that cannot be powered on
level: mid
New servers arrived but cannot be switched on in the planned row.

```text
$ pdu-status row-C --summary
row-C feed A: 17.8 kW of 18.0 kW (99 percent)
rack space free: 14 units
```
? What was missed in the plan?
+ Power headroom, since capacity planning counted only rack space
- Rack colour
- Cable length
- The number of labels
why: Power is often the first limit. Track kilowatts per row alongside space.

## Private cloud without a load balancer
level: senior
Teams keep using the public cloud for part of their applications.

```text
$ openstack service list -f value -c Name
nova
neutron
glance
keystone
```
? What is the most likely reason?
+ The private cloud lacks services users need, such as load balancing and object storage
- Users do not like new tools
- The servers are too fast
- Keystone is too secure
why: The catalogue misses basic services. List user needs before choosing a platform.

## A disk swap that took half a day
level: junior
A routine task waits in the colocation ticket queue.

```text
$ ticketctl show CAGE-8812
Task: replace disk bay 4 in rack B14 unit 22
Priority: routine   SLA: 4 business hours   Fee: 85 per task
Status: waiting for remote hands
```
? What should the contract and process include?
+ A pre approved task list, clear labels, written instructions and a faster response for failures
- Nothing, since waiting is normal
- Visit the site for every task
- Cancel the colocation
why: Remote hands work from written tasks. Pre-approval and good instructions cut delay and cost.
