---
title: Network and tracing with ss, strace and bpftrace
minutes: 14
summary: Inspect sockets and retransmits, trace system calls with strace, and use bpftrace one liners when you need to see what the kernel is doing right now.
---

When the resources look fine but a service is slow or failing, the answer is often in how it talks to the network or what system calls it makes. This lesson covers the tools that look inside a running system without changing it.

## What you will learn

- Reading socket state with ss
- Retransmits, queues and what they mean
- Tracing system calls safely
- bpftrace one liners for kernel events
- Choosing the lightest tool

## Sockets with ss

`ss` shows sockets and their state faster than older tools. Start with a summary, then look at listening sockets, then at connections with internal TCP details.

```console
$ ss -s
Total: 3840
TCP:   3612 (estab 3011, closed 410, orphaned 3, timewait 405)
$ ss -ltnp | head -5
$ ss -tin state established '( dport = :5432 )' | head -6
(this is a simulated illustration, not a real incident)
```

A very large number of sockets in **TIME_WAIT** is normal for busy clients that open many short connections. A large number in **CLOSE_WAIT** means the remote side closed and your application never closed its end, which is a bug. A listening socket whose `Recv-Q` is near its `Send-Q` limit means the accept queue is full, so connections are dropped before the application takes them.

## Retransmits and drops

TCP retransmits mean packets were lost or delayed. A few are normal, a rising rate is a problem. Check counters on the host and on the interface.

```bash
nstat -az TcpRetransSegs TcpExtListenDrops TcpExtTCPTimeouts
ip -s link show dev eth0
sar -n ETCP 1 5
```

Retransmits plus interface errors point to a bad link or cable. Retransmits without interface errors point to congestion or a faulty device in the path. Listen drops point to an application that cannot keep up with accepts. Compare with what the other end sees.

## Tracing system calls

`strace` shows every system call a process makes. It is invaluable for finding which file, socket or lock a stuck process waits on, but it slows the target noticeably, so use it briefly and on one process.

```bash
sudo strace -f -tt -T -p 4321 -e trace=network,file -o /tmp/trace.txt -s 80
sudo strace -c -p 4321 -- sleep 10
```

The `-T` option prints the time spent in each call, so slow calls stand out. The `-c` option summarizes counts and time per call, which finds hot spots such as millions of tiny `read` calls or a long `futex` wait. For a lower overhead view on a busy server, use `perf trace` or a tracer based on eBPF.

## bpftrace

**eBPF** runs small verified programs inside the kernel, safely and with low overhead. `bpftrace` gives a short scripting language for them. These one liners answer common questions without any change to the application.

```bash
sudo bpftrace -e 'tracepoint:syscalls:sys_enter_openat { @[comm] = count(); }'
sudo bpftrace -e 'tracepoint:tcp:tcp_retransmit_skb { @[ntop(args->daddr)] = count(); }'
sudo bpftrace -e 'kprobe:vfs_read { @start[tid] = nsecs; } kretprobe:vfs_read /@start[tid]/ { @us = hist((nsecs - @start[tid]) / 1000); delete(@start[tid]); }'
```

The first counts file opens by process name, the second counts retransmits by destination address, and the third prints a histogram of read latency in microseconds. Press Ctrl-C to print the maps. You need a recent kernel and root, and you should test on a non production host before running a new script in production.

## Pick the lightest tool

Start with counters, which cost nothing: `nstat`, `ss`, `/proc` and `sar`. Move to sampling, such as `perf`, which is cheap. Use tracing of individual events, such as `strace` and bpftrace on hot paths, only when you need it and for a short time. Capture packets with `tcpdump` when you need to see what is on the wire, with a filter and a count limit.

## Write it down

Record the question, the command, the time and the result. A trace without notes is hard to interpret later. Turn the commands that found a real problem into a runbook entry and, where they are cheap, into dashboards and alerts.

```diagram
title: Network and tracing with ss, strace and bpftrace
node: c | Counters | 0 | 1 | ss, nstat, sar, /proc. | Not collected. | observe
node: p | Sampling | 1 | 0 | perf at 99 Hz. | No symbols. | process
node: t | Tracing | 1 | 2 | strace, bpftrace. | Heavy on hot paths. | security
node: w | Wire view | 2 | 1 | tcpdump with filters. | Capturing everything. | edge
edge: c | p
edge: c | t
edge: t | w
```

## Incident: Connections dropped before the application saw them

> **Incident:** Clients saw random connection resets under load, yet the application logs showed nothing.

```console
$ nstat -az TcpExtListenDrops TcpExtListenOverflows
TcpExtListenOverflows           41820              0.0
TcpExtListenDrops               41820              0.0
(this is a simulated illustration, not a real incident)
```

The accept queue overflowed because the application accepted connections from a single slow thread. The team raised the listen backlog and the matching kernel limit, moved accepting to several worker processes, and added an alert on listen overflows.

## Common mistakes

- Running strace on a busy production process for minutes
- Confusing TIME_WAIT with a leak
- Ignoring CLOSE_WAIT
- Running an untested bpftrace script in production
- Capturing packets without a filter

```quiz
Q: What does a large number of CLOSE_WAIT sockets suggest?
+ The application is not closing connections the peer closed
- A healthy busy server :: That is TIME_WAIT.
- A full disk :: No.
- DNS failure :: No.
> It is usually an application bug.

Q: What do TcpExtListenDrops indicate?
+ The accept queue was full and connections were dropped
- A bad cable :: Interface errors show that.
- A full disk :: No.
- A DNS error :: No.
> The application did not accept fast enough.

Q: What does strace -c give you?
+ A summary of system call counts and time
- A packet capture :: No.
- A flame graph :: No.
- A memory dump :: No.
> It finds hot calls.

Q: What is a safe order of tools?
+ Counters, then sampling, then tracing
- Tracing first :: Heaviest.
- Packet capture of everything :: Heavy.
- Reboot :: Loses evidence.
> Start with the cheapest.
```

```cards
ss :: Tool to inspect sockets
TIME_WAIT :: Normal state after a connection closes
CLOSE_WAIT :: Peer closed, local side has not
strace :: Traces system calls of a process
bpftrace :: High level eBPF tracing language
```
