---
title: Linux performance debugging
summary: The USE method, the sixty second checklist and the commands for CPU, memory, disk and network.
module: linux-perf
---

## USE method

| Letter | Question |
|--------|----------|
| Utilization | How busy is the resource |
| Saturation | Is work queued behind it |
| Errors | Is it failing |

## Sixty second checklist

| Step | Command | Look for |
|------|---------|----------|
| 1 | `uptime` | Load trend |
| 2 | `dmesg -T` then tail | OOM, disk and network errors |
| 3 | `vmstat 1` | r, b, si, so, wa, st |
| 4 | `mpstat -P ALL 1` | One busy CPU |
| 5 | `pidstat 1` | Busy process |
| 6 | `iostat -xz 1` | await, aqu-sz |
| 7 | `free -m` | available |
| 8 | `sar -n DEV 1` | Throughput |
| 9 | `sar -n TCP,ETCP 1` | Retransmits |

## Memory facts

| Term | Meaning |
|------|---------|
| available | Memory that can be given to programs |
| page cache | Reclaimed on demand, not a problem |
| OOM kill | Look in dmesg and memory.events |

## Tools by resource

| Resource | Tool |
|----------|------|
| CPU | `perf record -F 99 -g -p PID` |
| Memory | `smem`, `/proc/PID/smaps_rollup` |
| Disk | `iostat -xz 1`, `biolatency` |
| Network | `ss -s`, `nstat -az` |
| Syscalls | `strace -c -p PID` |

## Handy commands

```bash
cat /proc/pressure/memory
```

```bash
ss -s
```

```bash
nstat -az TcpRetransSegs
```

## Debugging warnings

> **Warning:** Measure before you change. A tuning change made without evidence hides the cause and can make things worse.

> **Warning:** strace slows the traced process a lot. Use it briefly on one process and never leave it attached in production.

> **Warning:** Do not alert on free memory. Page cache is meant to fill spare memory, so use available memory and pressure.

> **Warning:** Test bpftrace scripts on a non production host first and keep probes narrow.

## More commands

```bash
perf stat -p PID -- sleep 10
```

```bash
cat /sys/fs/cgroup/memory.events
```

```bash
biolatency 10 1
```
