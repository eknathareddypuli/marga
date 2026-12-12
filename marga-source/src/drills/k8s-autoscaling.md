## The service that never scaled
level: junior
An HPA targeting 70 percent CPU stayed at its two replica minimum during a traffic spike.

```text
$ kubectl get hpa web -n shop
NAME   REFERENCE        TARGETS   MINPODS   MAXPODS   REPLICAS
web    Deployment/web   9%/70%    2         10        2
```
? What is the likely cause?
+ The CPU request is far larger than real usage, so utilization stays low
- The HPA is broken in this cluster
- The target should be 700 percent
why: Utilization is relative to the request, so an inflated request hides load.

## Flapping between 3 and 30 replicas
level: mid
An HPA oscillated every few minutes and the cache hit rate fell after each scale down.

```text
$ kubectl get hpa web -n shop -w
NAME   TARGETS    REPLICAS
web    35%/60%    30
web    88%/60%    30
web    41%/60%    3
```
? What should you change?
+ Add a scale down policy and a longer stabilization window and raise the minimum
- Remove the maximum
- Scale on memory only
why: Slow, bounded scale down keeps warm capacity during short quiet periods.

## The recommendation that caused an outage
level: senior
A VPA in Auto mode lowered memory on a batch service just before its monthly peak.

```text
$ kubectl get events -n shop --field-selector reason=OOMKilling | tail -2
LAST SEEN   TYPE      REASON       OBJECT          MESSAGE
3m          Warning   OOMKilling   pod/report-0    Memory cgroup out of memory: Killed process 4121 (java)
```
? What is the safer setup?
+ Use Off mode as an advisor and set a floor from the last peak
- Use Auto with a single replica
- Delete the memory limit
why: History may not include rare peaks, so keep a floor and review changes.

## Fifty workers and one database
level: mid
A backlog scaled a consumer to 50 pods and the database ran out of connections.

```text
$ kubectl logs deploy/worker -n jobs --tail=2
FATAL: remaining connection slots are reserved for non-replication superuser connections
FATAL: remaining connection slots are reserved for non-replication superuser connections
```
? What change prevents it?
+ Cap the maximum replicas by what the database can bear and add a connection pooler
- Remove the cap
- Scale on CPU instead
why: Autoscaling must respect the limits of the systems it calls.

## Consolidation during the nightly batch
level: mid
Consolidation replaced nodes while a long batch ran and the job restarted from the beginning.

```text
$ kubectl get events -A --field-selector reason=DisruptionTerminating | tail -1
default   2m   Normal   DisruptionTerminating   node/ip-10-0-3-17   Disrupting Node: Underutilized
```
? How do you protect it?
+ Add the do not disrupt annotation and a disruption budget for the batch window
- Turn off autoscaling forever
- Run it on spot with no checkpoints
why: Consolidation moves pods unless told not to, so protect long jobs.
