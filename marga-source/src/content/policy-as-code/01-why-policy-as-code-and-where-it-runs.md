---
title: Why policy as code and where it runs
minutes: 12
summary: Learn the three places a rule can run, in the pull request, at admission and in the live cluster, and how to choose.
---

A written rule such as "no container may run as root" protects nobody until a machine checks it. Policy as code turns the sentence into a small program that says yes or no to a change, every time, without a meeting.

## What you will learn

- The three enforcement points
- Validate, mutate and generate
- The main tools and how they differ
- What belongs in policy and what does not
- How to start without blocking everyone

## Three places to enforce

The earliest place is the **pull request**. A tool such as Conftest reads the YAML or Terraform in the change and fails the check, which is cheap and fast. The second place is **admission**. The Kubernetes API server asks a webhook or a built in policy whether to accept an object, so nothing bad is stored even if someone skips the pipeline. The third place is **audit**, where a controller scans what already runs and reports drift. You want at least two of the three, because each catches what the others miss.

## Validate, mutate and generate

A **validate** rule accepts or rejects an object. A **mutate** rule changes it, for example adding a default label or a security context. A **generate** rule creates another object, such as a default network policy whenever a namespace appears. Validation is the safest to start with, since it changes nothing. Mutation is convenient but surprising, so show what it did in the object annotations.

## The tools

**Kyverno** writes policy in YAML and feels like any other Kubernetes resource. **OPA** is a general engine with the Rego language, and **Gatekeeper** is the Kubernetes integration that wraps OPA with constraint templates. **Conftest** runs Rego on files outside the cluster. Kubernetes also ships **ValidatingAdmissionPolicy**, which uses the CEL expression language inside the API server with no extra pods. For simple checks the built in option has the fewest moving parts.

## Choosing

Pick Kyverno when your team knows YAML and wants generate and mutate rules with little new syntax. Pick OPA with Gatekeeper or Conftest when you also need the same rules for Terraform, CI and applications, because Rego is one language everywhere. Pick the built in policy for a few clear checks. Mixing is common, but every extra engine is another thing to upgrade and monitor.

## What belongs in policy

Good policy rules are objective and rarely argued: no privileged containers, images only from the approved registry, required labels, resource limits present. Rules that need judgement, such as "is this architecture sensible", belong in review. A rule that fails often for good reasons will be bypassed, so measure the fail rate and fix the rule or the guidance.

## Starting safely

Run every new rule in audit or warn mode first and read the report for two weeks. Fix the real findings, add exceptions with an owner and an end date for the rest, and only then switch to enforce. Document the reason for each rule in its message so a developer who is blocked knows what to change.

```diagram
title: Why policy as code and where it runs
node: pr | Pull request check | 0 | 1 | Conftest on YAML and Terraform. | Skipped by direct apply. | process
node: adm | Admission policy | 1 | 1 | API server asks the policy engine. | Webhook down and fail open. | security
node: api | API server | 2 | 0 | Stores accepted objects. | Accepts too much. | service
node: aud | Audit scan | 2 | 2 | Reports drift in live objects. | Nobody reads it. | observe
edge: pr | adm
edge: adm | api
edge: adm | aud
```

## Incident: A rule that blocked a deploy at 2 a.m.

> **Incident:** A new policy went straight to enforce and rejected the on call fix.

```console
$ kubectl apply -f hotfix.yaml
Error from server: admission webhook "validate.kyverno.svc" denied the request: require-labels: label team is required
(this is a simulated illustration, not a real incident)
```

The rule had been written as enforce on day one and the hotfix lacked the label. The team added the label to the template, moved the rule to audit for two weeks, and added a documented break glass exception that expires after a day.

## Common mistakes

- Enforcing a new rule before reading an audit report
- Rules with vague messages that do not say what to change
- No exception process, so people disable the engine
- Failing open or closed without deciding on purpose
- Running only one enforcement point

```quiz
Q: Which enforcement point runs before the change is merged?
+ The pull request check
- Admission ::  It runs when the object is applied.
- Audit :: It reports after the fact.
- Mutation :: It changes objects, it is not a point.
> Early checks are the cheapest to fix.

Q: What does a mutate rule do?
+ Changes the object
- Rejects the object :: That is validate.
- Deletes the object :: Not its job.
- Scans nodes :: That is audit.
> It can add defaults such as labels.

Q: Which option needs no extra controller pods?
+ ValidatingAdmissionPolicy
- Gatekeeper :: It runs as a controller.
- Kyverno :: It runs as a controller.
- Conftest :: It runs in CI only.
> It runs inside the API server with CEL.

Q: What should a new rule do first?
+ Run in audit or warn mode
- Enforce at once :: Risky.
- Be deleted :: No.
- Skip tests :: No.
> Read the report before you block anyone.
```

```cards
Validate :: Accept or reject an object
Mutate :: Change an object on the way in
Generate :: Create a related object
Audit :: Scan existing objects for violations
CEL :: The expression language of ValidatingAdmissionPolicy
```
