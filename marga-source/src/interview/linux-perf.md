## A server is slow. What do you do in the first minute?
level: junior
I run a fixed checklist: uptime, dmesg, vmstat, mpstat, pidstat, iostat, free and the sar network views. I read each for utilization, saturation and errors of CPU, memory, disk and network, which names the suspect resource before I use any deeper tool.

## The load average is 40 but the CPUs are idle. What is going on?
level: mid
On Linux the load includes tasks in uninterruptible sleep, so many are probably blocked on storage or a network file system. vmstat shows a high b column and iowait, and iostat or the mount shows the slow device. The fix is on the storage side, not CPU.

## How do you find which code is using CPU in production?
level: mid
Sample stacks with perf at 99 hertz for 30 seconds, then build a flame graph and look for wide boxes near the top. I make sure symbols are available, compare against a good period, and also check steal time and cgroup throttling before blaming the code.

## A container is OOM killed but the host has plenty of memory. Why?
level: senior
The cgroup memory limit applies to the container whatever the host has free. Memory.events shows oom_kill, and the working set is near memory.max. Heap plus non heap memory such as stacks and native libraries exceeded the limit, so I lower the heap share or raise the limit.

## How do you choose between perf, strace and bpftrace?
level: senior
Start with counters, which cost nothing, then sampling with perf, which is cheap, and only then event tracing. strace shows system calls but slows the process, so I use it briefly on one process. bpftrace gives low overhead kernel visibility, but I test scripts on a non production host first.
