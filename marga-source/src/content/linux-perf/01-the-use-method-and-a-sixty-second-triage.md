---
title: The USE method and a sixty second triage
minutes: 12
summary: Start every slow server investigation with the USE method and a fixed set of commands that finds the busy, saturated or failing resource in a minute.
---

When a server is slow, the worst move is to guess. A short, repeatable checklist turns a vague complaint into a named resource, and from there every later step is narrower. This lesson gives you the method and the first minute.

## What you will learn

- The USE method: utilization, saturation, errors
- A sixty second command checklist
- Reading load average correctly
- Pressure stall information
- When to stop checking and start tracing

## The USE method

For every resource, ask three questions. **Utilization** is how busy it is, as a percentage of time or capacity. **Saturation** is how much extra work is waiting because the resource is full, such as a run queue or an I/O queue. **Errors** is the count of failures, such as retransmits, disk errors or dropped packets. The resources are CPUs, memory, storage devices, network interfaces and the limits that sit above them, such as file descriptors, threads and cgroup quotas. A resource at high utilization, with saturation or errors, is your suspect.

## The sixty second checklist

Run these ten commands in order on the slow host. Each takes a few seconds, and together they cover all four main resources.

```console
$ uptime
$ dmesg | tail
$ vmstat 1 5
$ mpstat -P ALL 1 3
$ pidstat 1 3
$ iostat -xz 1 3
$ free -m
$ sar -n DEV 1 3
$ sar -n TCP,ETCP 1 3
$ top -b -n 1 | head -20
```

Read them with a question in mind. In `uptime`, are the three load averages rising or falling? In `dmesg`, are there out of memory kills, disk errors or network resets? In `vmstat`, is the `r` column larger than the CPU count, is `si` and `so` non zero for swapping, and what share of time is `us`, `sy`, `wa` and `st`? In `mpstat`, is one CPU at 100 percent while the others idle, which points to a single threaded bottleneck? In `iostat`, are `await` and `aqu-sz` high? In `free`, is `available` low? In the `sar` outputs, are throughput or retransmits unusual?

## Load average

On Linux the load average counts tasks that are runnable and tasks in uninterruptible sleep, which are mostly waiting on disk or a network file system. A load of 20 on 8 CPUs may mean CPU saturation, or may mean 20 processes stuck waiting for storage. The `vmstat` columns `r` and `b` and the iowait figure tell you which. Compare the load with the CPU count and with its trend over one, five and fifteen minutes.

## Pressure stall information

Modern kernels expose **PSI**, which measures the share of time that tasks were stalled waiting for CPU, memory or I/O. It is a direct saturation signal, and it works per cgroup, so it works inside containers.

```console
$ cat /proc/pressure/cpu /proc/pressure/memory /proc/pressure/io
some avg10=0.00 avg60=0.12 avg300=0.08 total=18430201
some avg10=4.31 avg60=3.90 avg300=1.77 total=90210333
full avg10=2.80 avg60=2.41 avg300=0.95 total=60118274
some avg10=0.55 avg60=0.40 avg300=0.21 total=7201334
full avg10=0.20 avg60=0.15 avg300=0.09 total=3110022
(this is a simulated illustration, not a real incident)
```

A `some` value of 4 percent means tasks were stalled for memory about 4 percent of the last ten seconds, and `full` means all non idle tasks were stalled at once. Anything persistent above a few percent is worth attention.

## Then narrow down

Once the checklist names a resource, choose a tool for that resource: profiling for CPU, memory accounting for RAM, block layer tools for disk, socket and packet tools for the network. Record what you saw with timestamps, since the problem may be gone by the time someone asks.

## Containers and cgroups

Inside a container the host's numbers may mislead. A container can hit its own CPU quota and be throttled while the host is idle, or hit its memory limit and be killed while the host has plenty free. Check `cpu.stat` for `nr_throttled`, `memory.events` for `oom_kill`, and the container's PSI files under its cgroup directory.

```diagram
title: The USE method and a sixty second triage
node: u | Utilization | 0 | 0 | How busy a resource is. | Averages hide spikes. | observe
node: s | Saturation | 0 | 1 | Work waiting in queues. | Not measured. | observe
node: e | Errors | 0 | 2 | Failures and retransmits. | Not in dashboards. | observe
node: r | Resources | 1 | 1 | CPU, memory, disk, network, limits. | Only CPU checked. | service
node: n | Next tool | 2 | 1 | Profile, trace or inspect. | Guessing instead. | process
edge: u | r
edge: s | r
edge: e | r
edge: r | n
```

## Incident: Load of forty with idle CPUs

> **Incident:** A server showed a load average of 40, but top showed the CPUs mostly idle, and the service was slow.

```console
$ vmstat 1 3
procs -----------memory---------- ---swap-- -----io---- -system-- ------cpu-----
 r  b   swpd   free   buff  cache   si   so    bi    bo   in   cs us sy id wa st
 1 38      0 812040  90210 5120330    0    0 18210     0 2100 3300  2  1 12 85  0
(this is a simulated illustration, not a real incident)
```

Thirty eight tasks were blocked in uninterruptible sleep and 85 percent of the time was iowait, so the load was storage, not CPU. The network file system behind the mount was slow. The team moved the hot path to local disk, and added alerts on iowait and on blocked tasks.

## Common mistakes

- Treating load average as CPU use
- Looking only at CPU
- Reading host numbers for a throttled container
- Changing settings before measuring
- Not saving the evidence

```quiz
Q: What does saturation mean in the USE method?
+ Extra work waiting because the resource is full
- The resource is broken :: That is errors.
- The resource is idle :: No.
- The resource is new :: No.
> Queues show saturation.

Q: What does Linux load average include besides runnable tasks?
+ Tasks in uninterruptible sleep
- Zombie processes :: Not counted.
- Stopped processes :: Not counted.
- Kernel threads only :: Not the rule.
> Blocked I/O raises load.

Q: Which vmstat column shows time waiting for I/O?
+ wa
- us :: User time.
- sy :: System time.
- st :: Stolen time.
> High wa means storage waits.

Q: What does PSI measure?
+ Time tasks were stalled waiting for a resource
- Disk size :: No.
- Network speed :: No.
- Process count :: No.
> It is a direct saturation signal.
```

```cards
USE method :: Check utilization, saturation and errors for every resource
Saturation :: Work queued because a resource is full
Load average :: Runnable plus uninterruptible tasks
PSI :: Pressure stall information from the kernel
iowait :: CPU idle time while waiting for I/O
```
