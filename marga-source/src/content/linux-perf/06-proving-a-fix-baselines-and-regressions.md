---
title: Proving a fix: baselines and regressions
minutes: 12
summary: Show that a performance change worked: record a baseline, change one thing, use percentiles, repeat runs and keep the evidence.
---

Performance fixes are easy to believe and hard to prove. Caches warm up, other tenants come and go, and a single fast run looks like a win. A simple routine of baseline, one change and repeat turns opinion into evidence.

## What you will learn

- A baseline before any change
- One change at a time
- Percentiles instead of averages
- Repeating runs to see noise
- Writing the result down

## Start with a baseline

Before you touch anything, record how the system behaves under a repeatable load: latency percentiles, throughput, CPU, memory, disk and network use. Write down the environment too, since kernel version, instance type and data size all change results.

```bash
uname -r; lscpu | grep "Model name"; free -m | head -2
wrk -t4 -c64 -d60s --latency http://localhost:8080/items | tee baseline-1.txt
```

Without a baseline, "it feels faster" is the only evidence you will have.

## Change one thing

If you change the thread count, the cache size and the kernel setting together, you cannot tell which one helped, and one may have hurt. Change one thing, measure, and keep or revert it. It feels slow, but it is the quickest way to a result you can trust.

## Percentiles and noise

An average hides the slow tail that users feel. Report median, 95th and 99th percentile latency. Run each test several times, discard a warm up run, and look at the spread. If the difference between before and after is smaller than the difference between two identical runs, you have measured noise, not a fix.

## Beware the usual traps

- **Cold versus warm cache**: the first run reads from disk, later runs read from memory.
- **Noisy neighbours** on shared hosts and burstable cloud instances whose CPU credits run out.
- **Load generator limits**: the test client can be the bottleneck.
- **Different data**: a test on a small dataset says little about production size.

Check that the load generator itself has spare CPU, and run on the same instance type as production.

## Keep the evidence

Save the commands, the raw output and a short note: what changed, what moved, what did not. A month later, when the number drifts back, this note is how you find out why.

```diagram
title: Proving a fix: baselines and regressions
node: b | Baseline | 0 | 0 | Measure first. | No record. | store
node: c | One change | 1 | 0 | Isolate cause. | Many at once. | service
node: r | Repeat runs | 2 | 0 | See the noise. | One lucky run. | service
node: n | Written note | 3 | 0 | Keeps evidence. | Lost later. | store
edge: b | c
edge: c | r
edge: r | n
```

## Incident: The fix that was a warm cache

> **Incident:** A tuning change cut a query from 900 ms to 40 ms in one test.

```console
$ hyperfine --warmup 1 --runs 10 "./query.sh"
Mean 38.9 ms, min 37.0 ms, max 41.2 ms
(this is a simulated illustration, not a real incident)
(this is a simulated illustration, not a real incident)
```

The first test ran after the data was already in cache, and the baseline had been taken cold. Repeating both with a warm up showed a real gain of about 15 percent, still useful but far from the first claim. The note recorded both numbers.

## Common mistakes

- Changing several settings at once.
- Comparing a cold baseline with a warm result.
- Reporting only the average latency.
- Running one test and calling it proven.
- Letting the load generator become the bottleneck.

```quiz
Q: Why record a baseline before changing anything?
+ It gives you a number to compare with, otherwise improvement is just an impression
- It makes the system faster :: Measuring does not change speed.
- It is required by Linux :: No rule requires it. It is a method.
- It replaces monitoring :: Monitoring is still needed.
> A claim of improvement needs a before and after under the same conditions.

Q: Why change only one thing at a time?
+ So you know which change caused the result
- Because Linux allows only one setting :: Many settings can change at once, which is the problem.
- To save disk space :: Space is not the reason.
- Because tests run faster :: Test duration is unrelated.
> With several changes, causes are tangled.

Q: Why report the 99th percentile as well as the average?
+ The slow tail is what many users feel and an average hides it
- Percentiles are always smaller :: They are usually larger than the average.
- Averages cannot be computed :: They can, they are just incomplete.
- Percentiles replace the baseline :: They are part of it, not a replacement.
> Tail latency drives complaints and timeouts.

Q: Two identical runs differ by 8 percent. A change shows a 5 percent gain. What do you conclude?
+ The gain is within the noise, so repeat more runs before claiming it
- The change is proven :: A gain smaller than run to run noise is not proof.
- The change is harmful :: The data does not show harm either.
- The test should be deleted :: The test is useful, it just needs more runs.
> Compare the effect with the spread between identical runs.
```

```cards
What goes in a baseline? :: Latency percentiles, throughput, resource use and the environment details
Why warm up? :: To avoid mixing cold cache results with warm ones
What is the test client trap? :: The load generator can be the bottleneck
What do you keep after the test? :: Commands, raw output and a short note
```
