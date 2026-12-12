---
title: Disk I/O and iostat
minutes: 12
summary: Measure storage latency and queueing with iostat, find which process causes I/O, and tell a slow device from an overloaded one or a full file system.
---

Storage is slower than memory by orders of magnitude, so a small queue can turn into big latency for every request that touches disk. Good diagnosis separates device speed, queueing, file system effects and the application's access pattern.

## What you will learn

- The numbers that matter in iostat
- Why utilization is misleading on modern devices
- Finding the process behind the I/O
- Space, inodes and file system problems
- Common fixes

## Reading iostat

Run `iostat -xz 1` and look at the per device lines. The key columns are the reads and writes per second, the throughput, the **await** time in milliseconds that a request waits including the queue, the **average queue size**, and the utilization.

```console
$ iostat -xz 1 2
Device   r/s    w/s   rkB/s   wkB/s  r_await  w_await  aqu-sz  %util
nvme0n1  120.0  900.0 4800.0  36000.0   0.40     9.80    8.70   97.0
(this is a simulated illustration, not a real incident)
```

A write latency near 10 ms on an NVMe device is high, and a queue size of 8 to 9 means requests are waiting behind each other. That is saturation. Compare the latency with what the device should deliver, which you can measure with `fio` when the system is quiet.

## Utilization is not capacity

The `%util` column says how much of the time the device had at least one request in flight. A device that handles many requests in parallel, such as an NVMe drive or a cloud volume, can show 100 percent while having room to spare. Use latency and queue size as the saturation signal, and use throughput and IOPS against the volume's limits.

## Cloud volume limits

Cloud block volumes have limits on IOPS and throughput that depend on type and size, and some have burst credits that run out. A volume that was fast for weeks may suddenly slow when credits are gone. Check the provider's volume metrics, compare with the documented limits, and resize or change type rather than tuning the file system.

## Who is doing the I/O

```bash
sudo iotop -oPa
pidstat -d 1 5
sudo biolatency-bpfcc 1 5
```

`pidstat -d` shows read and write rates per process. The bcc tool `biolatency` prints a histogram of block I/O latency, which shows whether there is a slow tail. For per file detail, use `fatrace` or `opensnoop`.

## Space and inodes

A file system can be full by bytes or by inodes. A service that writes many tiny files can run out of inodes while `df -h` shows free space. Deleted files that a process still holds open keep using space until it closes them.

```console
$ df -h /var; df -i /var
Filesystem      Size  Used Avail Use% Mounted on
/dev/nvme0n1p2   50G   50G     0 100% /var
Filesystem       Inodes   IUsed    IFree IUse% Mounted on
/dev/nvme0n1p2  3276800  210044  3066756    7% /var
(this is a simulated illustration, not a real incident)
```

```bash
sudo lsof +L1 | head
```

The `lsof +L1` command lists open files with a link count of zero, which is deleted but still held.

## The application's pattern

Random small synchronous writes are far slower than large sequential ones. Frequent `fsync` calls force each write to stable storage. Databases and queues are tuned around these facts. Batching, using a write ahead log, using the page cache for reads, and placing logs on a separate volume often help more than any kernel setting.

## Fixes by cause

If the device is at its limit, use faster or larger volumes, or spread load across several. If a single process is noisy, throttle it with cgroup I/O limits or the scheduler, or move it. If latency spikes come from the file system, check for a nearly full disk, a journal under pressure or fragmentation. If the load is reads, add memory so more is cached.

```diagram
title: Disk I/O and iostat
node: a | Application | 0 | 1 | Access pattern and fsync use. | Many tiny sync writes. | service
node: q | Block queue | 1 | 1 | Requests waiting. | Long queue. | queue
node: d | Device or volume | 2 | 1 | IOPS and throughput limits. | Burst credits gone. | store
node: m | Metrics | 1 | 2 | await, queue size, volume metrics. | Only %util watched. | observe
edge: a | q
edge: q | d
edge: d | m
```

## Incident: The volume that ran out of burst credits

> **Incident:** A database became slow every afternoon, and the cloud volume's burst balance was empty.

```console
$ iostat -xz 1 1 | tail -2
nvme1n1   10.0  300.0   400.0  4800.0   0.9  42.00  12.1  64.0
(this is a simulated illustration, not a real incident)
```

Write latency was 42 ms with a long queue and low throughput, which pointed to a throttled volume rather than a busy disk. The volume type had burst credits that ran out under the afternoon load. The team changed to a type with provisioned IOPS and alerted on the volume's own queue length.

## Common mistakes

- Using %util as the saturation signal on NVMe
- Ignoring cloud volume limits
- Fixing a full disk by looking only at df -h
- Tuning the kernel before changing the access pattern
- Sharing one volume between logs and database

```quiz
Q: Which iostat column shows the time a request waits including queueing?
+ await
- %util :: Busy time only.
- rkB/s :: Throughput.
- r/s :: Operations per second.
> High await is latency.

Q: Why is %util misleading on NVMe?
+ Devices handle many requests in parallel
- NVMe has no queue :: Wrong.
- It counts CPU :: No.
- It resets each second :: No.
> 100 percent may still have headroom.

Q: How can a disk be full with free space shown by df?
+ Inodes are exhausted
- It is encrypted :: No.
- It is mounted read only :: No.
- It has a label :: No.
> Check df -i, because exhausted inodes stop new files even when blocks are free.

Q: What can slow a cloud volume suddenly?
+ Exhausted burst credits or IOPS limits
- A new label :: No.
- More CPU :: No.
- A kernel logo :: No.
> Check the volume's own metrics.
```

```cards
await :: Average time an I/O request waits and runs
aqu-sz :: Average number of requests in the queue
IOPS :: I/O operations per second
fsync :: Call that forces data to stable storage
inode :: File system record for one file
```
