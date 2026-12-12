## Load of forty with idle CPUs
level: mid
A server showed a load average of 40 but top showed the CPUs mostly idle.

```text
$ vmstat 1 3
procs -----------memory---------- ---swap-- -----io---- -system-- ------cpu-----
 r  b   swpd   free   buff  cache   si   so    bi    bo   in   cs us sy id wa st
 1 38      0 812040  90210 5120330    0    0 18210     0 2100 3300  2  1 12 85  0
```
? What does the vmstat output point to?
+ Tasks blocked on I/O, because b is high and wa is large
- A CPU bottleneck
- A memory leak
why: Linux load includes uninterruptible sleep, which is usually storage waits.

## Slow only on the new instance type
level: mid
After a move to a new instance family a service was slower while CPU use looked normal.

```text
$ mpstat 1 3 | tail -2
Average:     all    41.20    0.00     6.10    0.00    0.00    0.20   22.50   30.00
```
? What explains it?
+ High steal time because the host is oversubscribed
- A bug in the application
- Too little swap
why: Steal is time taken by the hypervisor, which no guest tuning can fix.

## Killed with memory to spare
level: senior
A Java service was OOM killed repeatedly although the node had gigabytes free.

```text
$ cat /sys/fs/cgroup/memory.events
low 0
high 0
max 3102
oom 14
oom_kill 14
```
? What is the likely cause?
+ The cgroup limit was reached because the heap left no room for non heap memory
- The node is broken
- Swap is disabled on the node
why: The container limit applies whatever the host has free.

## The volume that ran out of burst credits
level: senior
A database became slow every afternoon and the cloud volume burst balance was empty.

```text
$ iostat -xz 1 1 | tail -2
nvme1n1   10.0  300.0   400.0  4800.0   0.9  42.00  12.1  64.0
```
? What should you do?
+ Change to a volume type with provisioned IOPS and alert on its queue length
- Tune the file system
- Add more CPU
why: Cloud volumes have limits and credits that the guest cannot see.

## Connections dropped before the application saw them
level: senior
Clients saw random resets under load while the application logs showed nothing.

```text
$ nstat -az TcpExtListenDrops TcpExtListenOverflows
TcpExtListenOverflows           41820              0.0
TcpExtListenDrops               41820              0.0
```
? What does the counter point to?
+ The accept queue overflowed, so raise the backlog and accept faster
- A bad cable
- A DNS failure
why: ListenOverflows means the kernel dropped connections the application had not accepted.
