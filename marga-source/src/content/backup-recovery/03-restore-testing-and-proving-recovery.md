---
title: Restore testing and proving recovery
minutes: 12
summary: Test restores on a schedule, check that the restored data is correct and usable, and measure real recovery time against your objective.
---

A backup job that finishes proves only that files were written. Recovery is proved when data is restored somewhere clean, passes checks and the clock matches your objective.

## What you will learn

- Why a green backup job is not proof
- Automated restore tests
- Verifying the data
- Measuring RTO for real
- Game days and tabletop exercises

## Success of a job is not success of a restore

A job can finish with empty files, a missing volume, a corrupt archive or a key that no one holds. Many teams learn this only during a crisis. Treat the first restore as part of building the backup, and repeat it on a schedule.

## Automate restore tests

Each night or week, restore a sample into an isolated environment, and let a script decide pass or fail. Rotate through systems so every tier is tested often enough for its criticality. Keep the restore environment separate so a bad copy cannot touch production.

## Check the data, not just the file

After the restore, run checks: row counts against a known baseline, a checksum, a query that must return known rows, a login and a simple user journey. For a database, start it and run a consistency check. A restore that completes but cannot start the application has failed.

```bash
sha256sum -c manifest.sha256
psql -d restored -c "select count(*) from orders;"
```

## Measure the real RTO

Time each step: finding the backup, copying data back, starting services, validating. Add the delay for people to be reached and decisions to be made. Compare the total with your stated RTO. Often the data transfer is the smallest part and the waiting is the largest.

## Practise as a team

Run a tabletop exercise where the team talks through a ransomware scenario and a game day where it actually restores a service. Include the people who would be called at night, and update the plan with what you learn.

```diagram
title: Restore testing and proving recovery
node: t | Scheduled test | 0 | 0 | Automatic. | Never run. | service
node: v | Verify data | 1 | 0 | Counts and checks. | File exists only. | security
node: m | Measure time | 2 | 0 | Real RTO. | Guessed. | store
node: g | Game day | 3 | 0 | Team practised. | First time in crisis. | service
edge: t | v
edge: v | m
edge: m | g
```

## Incident: The restore that took four days

> **Incident:** A planned recovery was expected to take four hours.

```console
$ restore-log summary
locate backup: 3h 10m
copy data: 5h
rebuild hosts: 31h
validate: 18h
(this is a simulated illustration, not a real incident)
(this is a simulated illustration, not a real incident)
```

Nobody had timed the whole path. Rebuilding hosts and validating took most of the time, not the data copy. The team automated host builds, wrote a validation script and re-tested until the measured time met the objective.

## Common mistakes

- Assuming a successful backup job means a working restore.
- Testing only once, at setup.
- Restoring into production to test.
- Checking that files exist, but not that data is correct.
- Never timing the full recovery.

```quiz
Q: Why is a successful backup job not enough?
+ It only proves that data was written, not that it can be restored
- Jobs never fail :: Jobs often fail silently.
- Restores are always instant :: Restores can take days.
- Jobs encrypt everything perfectly :: Not a guarantee of usability.
> Only a restore test proves recovery.

Q: Where should restore tests run?
+ In an isolated environment that cannot reach production
- Directly in production :: A bad copy could overwrite live data.
- On a developer laptop with real data :: Data protection risk.
- Nowhere, to save cost :: Then nothing is proven.
> Isolation keeps tests safe.

Q: What proves a restored database is usable?
+ It starts, passes consistency checks and returns known data
- The file size looks right :: Size does not prove correctness.
- The job exit code is zero :: It only proves the job ended.
- Someone says it should work :: That is not evidence.
> Checks must test the data and the application.

Q: Why time the whole recovery path?
+ Waiting and rebuilding often take longer than copying data
- Only data copy matters :: Often it is the smallest part.
- Timing is illegal :: It is normal practice.
- It lowers the RTO by itself :: Measuring does not reduce time, but shows what to fix.
> You can only improve what you measure.
```

```cards
Restore test environment? :: Isolated, disposable, never production
Good check? :: Known rows, checksums, app login
Tabletop? :: A talk-through of a scenario
Biggest RTO surprise? :: Waiting and rebuilding, not copying
```
