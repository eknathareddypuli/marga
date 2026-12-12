---
title: Renovate and automated dependency updates
minutes: 12
summary: Keep dependencies current with Renovate or Dependabot, group and schedule updates, auto-merge only safe ones, and avoid update floods and supply chain surprises.
---

Old dependencies carry security fixes you have not applied. Update bots open pull requests when new versions appear, so updates become small, regular changes instead of rare large ones.

## What you will learn

- What update bots do and what they update
- renovate.json: presets, schedule and limits
- Grouping and automerge rules
- Minimum release age and supply chain safety
- Dependabot compared with Renovate

## Small steps

A bot reads your package files, Dockerfiles, Helm charts, Terraform modules and workflow files, finds newer versions and opens pull requests with release notes. Your tests run on each one, so you see breakage while the change is small.

## Configuration

```json
{
  "extends": ["config:recommended"],
  "schedule": ["before 6am on monday"],
  "prConcurrentLimit": 5,
  "minimumReleaseAge": "3 days",
  "packageRules": [
    { "matchUpdateTypes": ["minor", "patch"], "matchPackageNames": ["eslint*"], "groupName": "lint tools" },
    { "matchUpdateTypes": ["patch"], "automerge": true }
  ]
}
```

A **schedule** and a limit on open pull requests prevent floods. **Grouping** puts related updates in one pull request. **Automerge** is safe only for changes your tests can judge, such as patch versions with good coverage.

## Safety

A new release may be malicious or broken. A **minimum release age** waits a few days so the community can notice problems. Pin images by digest where you can, review major updates by hand, and watch for packages that change owners.

## Dependabot or Renovate

Dependabot is built into GitHub and is simple to enable. Renovate supports more package managers and platforms, and more grouping and rule options. Pick one tool per repository so you do not get duplicate pull requests.

```diagram
title: From a new release to a merge
node: rel | New release | 0 | 1 | Published upstream. | May be unsafe. | service
node: bot | Update bot | 1 | 1 | Opens a pull request. | Floods without limits. | process
node: ci | Tests | 2 | 1 | Judge the change. | Weak tests pass bad updates. | process
node: mrg | Merge | 3 | 1 | By rule or review. | Automerge on risky updates. | service
edge: rel | bot
edge: bot | ci
edge: ci | mrg
```

## Incident: Two hundred pull requests in a day

> **Incident:** A bot flooded a long neglected repository and the team ignored all of it.

```console
$ gh pr list --author app/renovate --limit 3
214 open pull requests
#1042 Update dependency express to v5
#1041 Update dependency lodash to v4.17.21
(this is a simulated illustration, not a real incident)
```

A team enabled an update bot on a repository that had not been updated in two years. It opened two hundred pull requests in one day. Reviewers could not tell the important security fixes from minor bumps and closed everything. The team reset the configuration with a weekly schedule, a limit of five open pull requests, grouped updates and a three day release age, and cleared the backlog gradually.

## Common mistakes

- Enabling a bot on an old repository with no limits
- Automerging updates that tests cannot judge
- Merging a release the minute it is published
- Running two update tools on one repository

```quiz
Q: What does a schedule and PR limit prevent?
+ A flood of pull requests
- Security fixes :: No.
- Testing :: No.
- Releases :: No.
> They keep the update flow manageable.

Q: When is automerge reasonable?
+ For patch updates that good tests can judge
- For every major update :: No.
- Without tests :: No.
- For unknown packages :: No.
> Tests must be able to catch breakage.

Q: Why add a minimum release age?
+ It lets the community spot broken or malicious releases
- It speeds up merges :: No.
- It hides updates :: No.
- It removes tests :: No.
> A short wait reduces supply chain risk.

Q: What is a difference between Dependabot and Renovate?
+ Renovate supports more managers and rule options
- Dependabot has no pull requests :: No.
- Renovate has no config :: No.
- They are identical :: No.
> Renovate is more configurable, Dependabot is simpler.
```

```cards
Update bot :: Opens pull requests for new dependency versions
Automerge :: Merges a pull request that passes checks
Minimum release age :: A wait before accepting a new release
Grouping :: Combining related updates in one pull request
```
