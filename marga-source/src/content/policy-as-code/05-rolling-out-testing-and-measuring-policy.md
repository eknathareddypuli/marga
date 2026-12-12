---
title: Rolling out, testing and measuring policy
minutes: 12
summary: Roll out policy without blocking delivery, with audit first, tests, exceptions that expire, and metrics that show whether rules help.
---

Policy fails more often because of rollout than because of syntax. A rule that surprises people gets bypassed, and a bypassed rule is worse than none. This lesson is about making policy a service that developers accept.

## What you will learn

- A rollout ladder from audit to enforce
- Testing policy like application code
- Exceptions with owners and end dates
- Metrics that tell you if policy works
- Keeping the rule set small

## The rollout ladder

Move each rule through the same steps. First **audit**, where nothing is blocked and violations are reported. Second **warn**, where developers see a message in the pull request or at apply time. Third **enforce** for new objects only. Fourth **enforce everywhere**, after existing violations are fixed or excepted. Announce each step with a date. Skipping steps is how a Friday afternoon incident starts.

## Test policy like code

Keep a repository of policies, with sample objects that must pass and sample objects that must fail. Run the tests on every change, and run the full policy set against a copy of real manifests from your repositories before release. For Kyverno use the CLI test command, for Rego use `opa test` or `conftest verify`. A policy change is reviewed like application code and released with a version.

```bash
kyverno test policies/
opa test policies/ -v
conftest verify --policy policies/
```

## Exceptions that expire

Every real system has a legitimate exception, such as a monitoring agent that needs host access. Handle them in the open. An exception is an object or file that names the rule, the workload, the reason, the owner and an end date. Review the list every month and remove what is no longer needed. An exception list with no dates only grows.

## Measuring

Track a few numbers. The count of violations per rule over time shows whether teams are fixing problems. The number of blocked requests and the share that is a repeat shows rules that confuse people. The time to fix a violation shows how clear your messages are. The number of active exceptions shows pressure on the rule. Review them with the owners of the rules each month.

## Keep the set small

Every rule has a cost in review time, controller load and support questions. Start with the rules that prevent the worst outcomes: privileged containers, host mounts, untrusted registries, missing resource limits, and public storage. Add a rule only when you have seen the problem twice. Retire rules that no longer fail.

## Where the built in options fit

Kubernetes ValidatingAdmissionPolicy and MutatingAdmissionPolicy run in the API server with CEL expressions, which removes a webhook as a point of failure. For simple checks they are a good first choice, and engines such as Kyverno or Gatekeeper can supplement them for cross object logic and generation. Check which of them are generally available in your Kubernetes version before you depend on them.

```diagram
title: Rolling out, testing and measuring policy
node: a | Audit | 0 | 0 | Report only. | Never read. | observe
node: w | Warn | 0 | 1 | Message to the developer. | Ignored. | process
node: e | Enforce new | 0 | 2 | Blocks new objects. | No exception path. | security
node: m | Metrics | 1 | 1 | Violations, repeats, exceptions. | Not reviewed. | observe
edge: a | w
edge: w | e
edge: m | w
```

## Incident: Exceptions that never expired

> **Incident:** An audit found 140 policy exceptions, and most had no owner.

```console
$ kubectl get policyexception -A --no-headers | wc -l
140
(this is a simulated illustration, not a real incident)
```

Teams had added exceptions to unblock releases and never removed them. The platform team added an owner and an end date as required fields, a monthly review, and a dashboard of active exceptions per team.

## Common mistakes

- Skipping the audit and warn steps
- Exceptions without an owner or an end date
- No tests for policy changes
- Dozens of rules added at once
- Never measuring whether rules reduce risk

```quiz
Q: What is the safest first step for a new rule?
+ Audit
- Enforce everywhere :: Too risky.
- Delete the old rules :: No.
- Disable logging :: No.
> Read the report before blocking.

Q: What must every exception have?
+ An owner and an end date
- A secret :: No.
- A pager :: No.
- A new namespace :: No.
> Otherwise the list only grows.

Q: Which metric shows confusing messages?
+ Repeat blocks and time to fix
- Node count :: Unrelated.
- Image size :: Unrelated.
- Disk usage :: Unrelated.
> Long fix times mean unclear guidance.

Q: What is a reason to prefer a built in admission policy?
+ It removes a webhook as a point of failure
- It supports every language :: No.
- It needs no tests :: Still needs tests.
- It runs on nodes :: It runs in the API server.
> Fewer moving parts for simple checks.
```

```cards
Rollout ladder :: Audit, warn, enforce new, enforce everywhere
Exception :: A recorded, time limited permission to break a rule
kyverno test :: Runs policy tests from the CLI
ValidatingAdmissionPolicy :: A built in CEL based validation in the API server
Repeat block :: The same rule blocking the same team again
```
