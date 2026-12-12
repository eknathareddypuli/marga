---
title: CPU profiling with perf and flame graphs
minutes: 13
summary: Find which code burns CPU by sampling stacks with perf and reading flame graphs, and separate real compute from lock waits and throttling.
---

When the checklist says the CPUs are busy, the next question is which code is using them. Sampling profilers answer that with low overhead, and a flame graph turns thousands of samples into one picture you can read in seconds.

## What you will learn

- CPU states and what high system time means
- Sampling with perf
- Reading a flame graph
- Off CPU time and lock waits
- Throttling in containers

## Where the time goes

Split CPU time into user, system, iowait, steal and idle. High **user** time points at application code. High **system** time points at the kernel on behalf of the application: system calls, network processing, page faults or locking. High **steal** on a virtual machine means the hypervisor is giving your CPU to someone else, and no tuning inside the guest will help. One CPU at 100 percent while others idle means a single threaded bottleneck or a hot lock.

## Sampling with perf

`perf` samples what each CPU is running at a fixed rate and records the call stack. A rate of 99 hertz avoids lining up with timers that fire at 100. Sampling for 30 seconds is usually enough.

```bash
sudo perf top -F 99 -p 4321
sudo perf record -F 99 -g -p 4321 -- sleep 30
sudo perf report --stdio --no-children | head -40
```

Programs need symbols to show readable names. Install debug symbols for system libraries, build your own code with frame pointers or debug information, and for languages such as Java and Node use their own agents that write a map file for perf.

## Flame graphs

A **flame graph** draws every sampled stack. The x axis is the share of samples, sorted by name rather than by time, and the y axis is stack depth. A wide box is a function that was on the stack in many samples, so wide boxes near the top are where the CPU time is spent. Look for plateaus, which are functions with no children that use a lot of time, and for unexpected wide towers such as compression, logging or regular expressions in a hot path.

```bash
sudo perf script -i perf.data | stackcollapse-perf.pl | flamegraph.pl > cpu.svg
```

Compare a flame graph from a good time with one from the bad time. The difference is usually the answer.

## Off CPU time

A flame graph of CPU samples shows only code that is running. If the service is slow but the CPU is idle, the time is spent waiting: on locks, on disk, on the network or on another service. Tools that record **off CPU** time, such as `offcputime` from the bcc tools or bpftrace scripts, show the stacks of threads while they were blocked. Use tracing of dependencies and application metrics to find which wait it is.

## Containers and throttling

A container with a CPU limit gets a quota of CPU time per period. When it uses the quota early in the period, all its threads are paused until the next period, which is called **throttling**. Latency rises in steps, even when the node is nearly idle. Check the counters, and consider raising or removing the limit, giving the process fewer threads, or making the work cheaper.

```console
$ cat /sys/fs/cgroup/cpu.stat
usage_usec 982301234
user_usec 701200110
system_usec 281101124
nr_periods 18204
nr_throttled 6110
throttled_usec 3012455
(this is a simulated illustration, not a real incident)
```

Here 6110 of 18204 periods were throttled, about a third, so the service lost a third of its scheduling opportunities.

## Safe profiling in production

Sampling at 99 hertz costs little, and is normally safe to run for a short time on a busy server. Avoid tools that trace every function call or every event on hot paths without checking their overhead. Start on one instance, keep the capture short, and write the output to a disk with free space.

```diagram
title: CPU profiling with perf and flame graphs
node: c | CPU states | 0 | 1 | user, system, iowait, steal. | Only total checked. | observe
node: p | perf record | 1 | 0 | Samples stacks at 99 Hz. | No symbols. | process
node: f | Flame graph | 2 | 0 | Wide boxes are hot code. | Misread axis. | observe
node: o | Off CPU view | 1 | 2 | Time blocked on locks and I/O. | Never looked at. | observe
node: t | Throttling | 2 | 2 | cgroup quota exhausted. | Idle node, slow pod. | security
edge: c | p
edge: p | f
edge: c | o
edge: c | t
```

## Incident: Slow only on the new instance type

> **Incident:** After a move to a new instance family a service was slower, and CPU use looked normal.

```console
$ mpstat 1 3 | tail -2
Average:     all    41.20    0.00     6.10    0.00    0.00    0.20   22.50   30.00
(this is a simulated illustration, not a real incident)
```

The steal column was 22 percent. The instances were oversubscribed on a shared host, and profiling the guest found nothing since the time was taken outside it. The team moved to dedicated instances for the latency sensitive tier and added steal time to the dashboard.

## Common mistakes

- Profiling without symbols
- Reading the flame graph x axis as time
- Ignoring steal in virtual machines
- Treating a throttled container as a slow application
- Running heavy tracers on a busy production host

```quiz
Q: What does high system CPU time suggest?
+ The kernel is busy on behalf of the application
- Idle CPUs :: No.
- A slow disk only :: Not exactly.
- No work :: No.
> Check system calls, network and page faults.

Q: What does a wide box in a flame graph mean?
+ That function was on the stack in many samples
- It ran for a long single call :: Not necessarily.
- It has many children :: Not the meaning.
- It is new code :: No.
> Width is share of samples.

Q: Why use 99 hertz rather than 100?
+ To avoid lining up with timers
- It is faster :: No.
- It is required :: No.
- It saves disk :: No.
> A lockstep sample can mislead.

Q: What does nr_throttled count?
+ Periods in which a container hit its CPU quota
- Killed processes :: No.
- Network drops :: No.
- Cache misses :: No.
> Throttling adds latency on idle nodes.
```

```cards
perf :: Linux sampling profiler
Flame graph :: A picture of sampled stacks by share
Off CPU time :: Time a thread is blocked, not running
Steal time :: CPU taken by the hypervisor
Throttling :: Pausing a cgroup that used its CPU quota
```
