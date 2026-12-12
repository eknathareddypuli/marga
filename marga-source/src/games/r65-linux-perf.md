## Load forty with idle CPUs
module: linux-perf
level: Advanced
minutes: 7
lesson: linux-perf/the-use-method-and-a-sixty-second-triage
summary: A server is slow, load is high and the CPUs are idle. Find the real bottleneck.
intro: A checkout service is slow. Monitoring shows a load average of 40 on an 8 core host, but top shows the CPUs mostly idle.

### s1
text: What do you do first? Choose the action you would take next.
- Run vmstat and iostat and look at blocked tasks, iowait and device latency => s2 | 2 | Check saturation of every resource before acting. Example: vmstat shows 38 blocked tasks and 85 percent iowait
- Add more CPU cores => s2 | 1 | It will not help if the wait is storage. Example: Load stays high and cost rises
- Restart the service => end-fail | 0 | You lose evidence and the cause remains. Example: The slowness returns in minutes

### s2
text: What does it point to? Choose the action you would take next.
- Storage latency, probably a slow network file system or volume, so find the mount and its metrics => s3 | 2 | Blocked tasks and iowait mean waiting on storage. Example: The mount is a network file system with high latency
- A memory leak in the application => s3 | 1 | No sign of swapping or growth. Example: Memory is flat
- A DNS problem => end-fail | 0 | Not suggested by the numbers. Example: DNS lookups are fast

### s3
text: How do you fix and prevent it? Choose the action you would take next.
- Move the hot path to local disk, alert on iowait and blocked tasks and write the finding in the runbook => end-win | 2 | Fix the cause and add detection. Example: The next incident is caught in minutes
- Reboot the host every night => end-ok | 1 | You hide the problem. Example: It returns each day
- Raise the load alert threshold => end-fail | 0 | You hide the signal. Example: The slowness goes unnoticed

### end-win
end: win
text: The storage wait was found, the hot path moved and an alert now watches iowait.
takeaway: Check saturation of every resource, then fix and alert on the one that waits.

### end-ok
end: ok
text: The slowness was reduced but the cause is unexplained.
takeaway: Find the cause. Review the lesson and try again.

### end-fail
end: fail
text: Evidence was lost or the wrong resource was changed.
takeaway: Measure before you change. Review the lesson and try again.
