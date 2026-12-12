---
title: Memory, swap and the OOM killer
minutes: 13
summary: Read memory numbers correctly, tell page cache from real pressure, understand swap and cgroup limits, and diagnose out of memory kills.
---

Memory is the resource most often misread. A server with almost no free memory may be perfectly healthy, and a server with plenty free may still kill a process. Knowing the difference saves you from both false alarms and real outages.

## What you will learn

- Free, available, cache and buffers
- Swap and what swapping really signals
- Finding which process uses memory
- How the OOM killer and cgroup limits decide
- A diagnosis routine

## Free versus available

Linux uses spare memory for the **page cache**, which holds recently read file data to avoid disk reads. That memory is reclaimed instantly when a program needs it. So the `free` column is nearly always small on a busy server, and the useful figure is **available**, which is an estimate of how much can be given to programs without swapping.

```console
$ free -m
               total        used        free      shared  buff/cache   available
Mem:           15990        6120         310         240        9560        9420
Swap:           2047           0        2047
(this is a simulated illustration, not a real incident)
```

Here only 310 MiB is free, but 9420 MiB is available, so the host is fine.

## Swap

Swap moves rarely used pages to disk. A little swap in use with no activity is harmless. The warning sign is **swapping in progress**: the `si` and `so` columns in `vmstat` above zero over time, together with high `wa`, means the system is moving pages back and forth and the application stalls. Many container platforms disable swap, so a node that runs out of memory kills things instead.

## Who is using it

Resident set size, or RSS, is the memory a process holds in RAM. Proportional set size, or PSS, divides shared pages among their users and sums to a truer total. Use `ps`, `smem` or `/proc/PID/smaps_rollup`, and for the kernel itself look at slab use.

```bash
ps -eo pid,comm,rss --sort=-rss | head -10
grep -E 'Pss|Rss|Swap' /proc/4321/smaps_rollup
grep -E 'MemAvailable|Slab|Dirty|Mapped' /proc/meminfo
```

A process whose RSS grows without bound is a leak, or an unbounded cache. A steadily growing page cache is normal. Growing slab memory points to a kernel object leak or very many open files and connections.

## The OOM killer

When the kernel cannot find memory, it picks a process to kill, based on a score that grows with memory use and can be adjusted with `oom_score_adj`. The kill is logged.

```console
$ dmesg -T | grep -i -E 'out of memory|killed process' | tail -2
[Tue Dec  1 09:41:12 2026] Out of memory: Killed process 4121 (java) total-vm:9120344kB, anon-rss:6120110kB, file-rss:0kB
(this is a simulated illustration, not a real incident)
```

In containers the limit is the cgroup's `memory.max`. The container is killed when its own usage reaches the limit even if the host has plenty of memory. Check `memory.events` for the `oom_kill` count and `memory.current` for use. Remember that file cache inside the cgroup counts toward the limit but is reclaimed first, so a high `memory.current` alone does not mean trouble. The **working set** is a better figure.

## Setting limits sensibly

Set a memory limit above the true peak plus headroom, set the request near the typical use, and make runtimes aware of the limit. Java should use a percentage of container memory for the heap, and Go and Node have settings for their own limits. Leave room for the runtime's non heap memory, thread stacks and native libraries, or the container will be killed even when the heap looks fine.

## Pressure and tuning

Memory PSI shows stalls from reclaim before the killer acts, and is a good alert. Tune with care: lowering `vm.swappiness` makes the kernel prefer dropping cache over swapping, and a userspace OOM daemon can act earlier than the kernel. Change one setting at a time and measure. Most memory problems are fixed in the application, not in sysctl.

## A routine

When memory looks wrong, check available memory and swap activity, then the top RSS processes, then the kernel log for kills, then the cgroup events if a container is involved, and finally the trend over days to separate a leak from a spike.

```diagram
title: Memory, swap and the OOM killer
node: c | Page cache | 0 | 0 | Reclaimed when needed. | Mistaken for use. | store
node: a | Applications | 0 | 2 | Anonymous memory, heap and stacks. | Leak. | service
node: s | Swap | 1 | 1 | Cold pages on disk. | Thrashing. | store
node: k | Reclaim and OOM killer | 2 | 1 | Frees memory or kills. | Limit too low. | security
edge: c | k
edge: a | k
edge: a | s
edge: s | k
```

## Incident: Killed with memory to spare

> **Incident:** A Java service was OOM killed repeatedly although the node had gigabytes free.

```console
$ cat /sys/fs/cgroup/memory.events
low 0
high 0
max 3102
oom 14
oom_kill 14
(this is a simulated illustration, not a real incident)
```

The container limit was 2 GiB and the heap was set to 1.9 GiB, leaving no room for thread stacks, metaspace and native memory. The heap was lowered to 70 percent of the limit, and the dashboard now shows working set against the limit.

## Common mistakes

- Reading free as the available memory
- Alerting on cache growth
- A heap size equal to the container limit
- Ignoring non heap memory
- Raising limits instead of finding the leak

```quiz
Q: Which figure shows memory that can be given to programs?
+ available
- free :: Excludes reclaimable cache.
- shared :: Not the figure.
- total :: Not the figure.
> Cache is reclaimed on demand.

Q: What indicates active swapping trouble?
+ si and so non zero together with high wa
- Swap exists :: Harmless alone.
- Cache is large :: Normal.
- Free is low :: Normal.
> Pages are moving in and out.

Q: When is a container OOM killed?
+ When its own usage reaches the cgroup limit
- Only when the host is full :: Not required.
- When CPU is high :: No.
- Never :: No.
> memory.max is enforced per cgroup.

Q: Why not set the Java heap equal to the container limit?
+ Non heap memory also needs room
- Java ignores limits :: No.
- It disables GC :: No.
- It speeds startup :: No.
> Leave headroom for stacks and native memory.
```

```cards
Page cache :: File data kept in RAM and reclaimed when needed
Available :: Estimate of memory usable without swapping
RSS :: Memory a process holds in RAM
OOM killer :: Kernel mechanism that kills a process to free memory
memory.max :: The cgroup memory limit
```
