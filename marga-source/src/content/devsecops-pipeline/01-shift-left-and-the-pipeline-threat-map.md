---
title: Shift left and the pipeline threat map
minutes: 12
summary: Place the right security check at each stage of the pipeline, from the editor to production, and treat the pipeline itself as a target.
---

DevSecOps means security checks are part of the delivery pipeline and owned by the team that ships, not a gate at the end run by a different group. The idea of shifting left is to find a problem when it is cheapest to fix, which is while the author still remembers the code.

## What you will learn

- Which check belongs at which stage
- The difference between preventing, detecting and responding
- Why the pipeline is itself a target
- How to keep checks fast enough to be used
- What to measure

## Checks by stage

In the **editor and commit** stage, use pre commit hooks and editor plugins for secret detection and linting, because feedback arrives in seconds. In the **pull request** stage, run static analysis, dependency scanning, secret scanning and infrastructure as code checks, and require review. In the **build** stage, create an SBOM, sign the artifact and record provenance. In the **deploy** stage, verify signatures and apply admission policy. In **runtime**, run dynamic tests against staging, monitor, and keep scanning images already deployed, because new vulnerabilities are published every day.

## Prevent, detect, respond

A good program uses all three. Prevention stops the known bad: blocked secrets, forbidden registries, unsigned images. Detection finds the rest: scans, audit logs, anomaly alerts. Response is the practiced path from alert to fix, with owners and a clock. Teams that only prevent are surprised by the first thing they did not predict.

## The pipeline is a target

A CI system holds credentials that can push to production, so attackers go after it. Treat runners as sensitive systems. Give each job only the permissions it needs, use short lived identity tokens instead of stored cloud keys, isolate untrusted code such as pull requests from forks, and pin third party actions and tools by immutable reference. In March 2026 the Trivy scanner's GitHub Action was compromised and its version tags were moved to code that stole job secrets, and only workflows pinned to a commit SHA were safe. A security tool in your pipeline runs with your secrets, so it needs the same care as any dependency.

## Speed decides adoption

A check that takes 20 minutes will be skipped or moved to a nightly job where nobody reads it. Keep the pull request checks under a few minutes by scanning only changed files where possible, caching databases, running slow tests in parallel, and moving the deepest scans to a schedule. Fail the build only on findings you are prepared to fix now, such as new high severity issues, and report the rest.

## Ownership and noise

Findings must reach the team that can fix them, in the tool they already use, with a clear owner and a due date based on severity. A scanner with hundreds of old findings trains people to ignore it. Start with a baseline: accept the current state, block new problems, and burn down the backlog on a schedule.

## What to measure

Track the mean time to fix by severity, the share of repositories with each check enabled, the number of secrets found in commits and how fast they were revoked, the age of the oldest critical finding, and the percentage of production images with a signature and an SBOM. A few honest numbers beat a long dashboard.

```diagram
title: Shift left and the pipeline threat map
node: c | Commit | 0 | 0 | Pre commit secret and lint checks. | Hooks skipped. | process
node: p | Pull request | 0 | 2 | SAST, dependencies, IaC, review. | Slow and ignored. | security
node: b | Build | 1 | 1 | SBOM, signing, provenance. | Runner compromised. | service
node: d | Deploy | 2 | 0 | Verify and admit. | No verification. | security
node: r | Runtime | 2 | 2 | DAST, monitoring, rescans. | New CVEs unseen. | observe
edge: c | p
edge: p | b
edge: b | d
edge: b | r
```

## Incident: A scanner that read the secrets

> **Incident:** A security scan step in CI used a moving version tag, and a malicious release exposed the job's tokens.

```console
$ grep -n "uses:" .github/workflows/scan.yml
12:      - uses: example-org/scanner-action@v1
(this is a simulated illustration, not a real incident)
```

The reference was a tag the publisher could move. The team pinned the action to a reviewed commit SHA, reduced the job to read only permissions without secrets, rotated every token the job could reach in one step, and added a rule that fails any workflow with an unpinned action.

## Common mistakes

- Putting all checks in a slow nightly job
- Failing builds on old findings nobody can fix
- Long lived cloud keys in CI variables
- Unpinned third party actions and tools
- Findings that reach no owner

```quiz
Q: What does shifting left mean?
+ Finding problems earlier, when they are cheaper to fix
- Moving security to the end :: The opposite.
- Skipping reviews :: No.
- Using one tool only :: No.
> Feedback near the author is fastest.

Q: Why pin an action to a commit SHA?
+ A tag can be moved and a SHA cannot
- SHAs are shorter :: They are longer.
- It speeds the build :: Not the reason.
- It hides the code :: No.
> Immutable references resist tag rewrites.

Q: How should a new scanner be introduced?
+ Baseline current findings and block only new ones
- Fail on every old finding :: Teams will bypass it.
- Disable it :: Pointless.
- Run it yearly :: Too slow.
> Burn down the backlog on a schedule.

Q: What credential type should a CI job prefer?
+ Short lived identity tokens
- Long lived cloud keys :: Risky.
- Shared passwords :: Risky.
- Personal tokens :: Risky.
> Stored keys are what attackers look for.
```

```cards
Shift left :: Run checks earlier in the delivery flow
Baseline :: Accepting current findings to block only new ones
Pinning :: Referencing an immutable version such as a commit SHA
Short lived token :: A credential that expires quickly
MTTR :: Mean time to repair, here to fix a finding
```
