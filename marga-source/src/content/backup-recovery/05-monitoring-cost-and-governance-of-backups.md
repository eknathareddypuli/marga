---
title: Monitoring, cost and governance of backups
minutes: 12
summary: Watch backup jobs and their size, control storage cost and retention, meet legal needs and keep the programme honest with owners and audits.
---

A backup system fails quietly. It needs its own monitoring, a budget and clear ownership, or it decays until the day it is needed.

## What you will learn

- What to monitor
- Using backup size as a signal
- Retention, cost and legal holds
- Ownership and audits
- Reporting to the business

## Monitor the job and the result

Alert on missed or failed jobs, jobs that run much longer than usual, and backups older than the target RPO. Report coverage: which systems have no backup at all. A dashboard that shows only green for jobs that ran hides the systems that never started.

## Size is a signal

Backup size and change rate follow a pattern. A sudden jump in changed data, or a drop in how well it deduplicates or compresses, can mean mass encryption is happening. Alert on large deviations, because encrypted data compresses poorly. This can be the earliest warning you get.

## Retention, cost and holds

Keep what you need: short retention for frequent copies, longer for monthly and yearly. Lifecycle rules move old data to cheaper storage and delete it when due. Legal or regulatory holds can override deletion, so deletion must be controlled and logged. Forecast cost from growth, and review it.

```json
{ "Rules": [ { "ID": "monthly", "Status": "Enabled", "Transitions": [ { "Days": 30, "StorageClass": "GLACIER" } ], "Expiration": { "Days": 365 } } ] }
```

## Owners and audits

Each system needs a named owner who signs the objectives and reviews restore test results. Audit who can delete backups, change retention or read keys. Review access at least each quarter and after staff changes, and record exceptions.

## Report in business terms

Report to leaders in terms they use: percent of critical systems with a tested restore in the last quarter, measured recovery time against objective, and open risks. Numbers like this get budget for the work and show where to invest next.

```diagram
title: Monitoring, cost and governance of backups
node: m | Monitor | 0 | 0 | Failures seen. | Silent. | service
node: s | Size signal | 1 | 0 | Alerts on jumps. | Missed. | security
node: r | Retention | 2 | 0 | Lifecycle. | Unbounded. | store
node: o | Owners | 3 | 0 | Named. | Nobody. | security
edge: m | s
edge: s | r
edge: r | o
```

## Incident: The nightly job that quietly stopped

> **Incident:** Backups reported success for weeks, but no data had changed in the archive.

```console
$ backup-report --system billing
last job: success (0 files changed)
last data change: 41 days ago
(this is a simulated illustration, not a real incident)
(this is a simulated illustration, not a real incident)
```

A credential change meant the job read an empty path and still ended with success. An alert on backup size and age would have caught it in a day. The team added coverage, size and age alerts, and a monthly restore test.

## Common mistakes

- Alerting only on failed jobs, not on missing or empty ones.
- Ignoring sudden changes in backup size.
- Keeping every copy forever with no lifecycle.
- No named owner for each system.
- Never reporting recovery status to the business.

```quiz
Q: Why alert on backup size?
+ A sudden change can show mass encryption or an empty backup
- Size has no meaning :: It is a useful signal.
- It reduces backup time :: Alerts do not change speed.
- It encrypts the data :: Alerts only notify.
> Encrypted data compresses poorly, and empty backups are tiny.

Q: What should a coverage report show?
+ Systems with no backup or no recent successful backup
- Only systems with green jobs :: It hides what is missing.
- Server colours :: Not meaningful.
- Backup software version only :: It does not show coverage.
> Missing systems are the biggest risk.

Q: What do lifecycle rules do?
+ Move old backups to cheaper storage and delete them when due
- Make backups immutable :: That is a lock setting.
- Restore data automatically :: They manage storage age.
- Encrypt data :: They do not encrypt.
> They control cost and retention.

Q: Why name an owner for every system?
+ Someone must sign objectives and review restore results
- Owners are paid per backup :: Not the reason.
- It removes the need for testing :: Testing still matters.
- It speeds up storage :: Ownership does not change speed.
> Accountability keeps the programme from decaying.
```

```cards
Alert on? :: Failed, missed, old and unusual backups
Size jump may mean? :: Mass encryption or an empty source
Legal hold? :: Overrides deletion for a case
Business metric? :: Percent of critical systems with a tested restore
```
