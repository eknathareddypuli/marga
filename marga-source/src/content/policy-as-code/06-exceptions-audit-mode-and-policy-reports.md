---
title: Exceptions, audit mode and policy reports
minutes: 12
summary: Handle the teams a policy blocks without weakening it: audit and warn modes, time limited exceptions, namespace scoping and reading policy reports.
---

Every policy meets a team it blocks for a good reason. If the only answer is switch the policy off, you will do that a lot, and soon you have no policy. A good setup makes exceptions cheap to ask for, visible to everyone and easy to end.

## What you will learn

- Audit, warn and enforce as a rollout ladder
- Scoping a policy instead of weakening it
- Exceptions as reviewed, expiring objects
- Reading policy reports to find real violations
- Who owns each exception

## Three strengths of the same rule

A policy rule does not have to block on day one. Kyverno has `validationFailureAction` set to `Audit` or `Enforce`. Gatekeeper has `enforcementAction` set to `dryrun`, `warn` or `deny`. The same rule can be moved up the ladder as teams fix their workloads: first record, then warn the person at `kubectl apply`, then deny.

Moving a rule up only after the violation count is near zero means enforcement rarely surprises anyone. Moving it up while hundreds of workloads violate it means the first deploy after the change fails and the policy gets the blame.

## Scope first, exception second

Before you grant an exception, ask whether the rule is aimed too widely. A rule against privileged containers should not apply to the CNI agent in `kube-system`, and saying so in the policy with `match` and `exclude` blocks, or Gatekeeper `excludedNamespaces`, is a design decision that lives in one reviewed place.

Keep exclusions short and specific. Exclude by namespace plus a label, not by a wildcard on names. A wide exclusion is an exception that nobody will ever review.

## Exceptions as objects

Kyverno has a `PolicyException` resource that names the policy, the rule and the exact workload. Because it is a normal Kubernetes object it can be reviewed in a pull request, labeled with an owner and a ticket, and given an expiry in an annotation that a small job checks.

```yaml
apiVersion: kyverno.io/v2
kind: PolicyException
metadata:
  name: legacy-batch-root
  namespace: batch
  annotations:
    owner: team-data
    ticket: PLAT-1182
    expires: "2027-03-31"
spec:
  exceptions:
  - policyName: disallow-run-as-root
    ruleNames: [check-run-as-non-root]
  match:
    any:
    - resources:
        kinds: [Pod]
        namespaces: [batch]
        names: [legacy-batch-*]
```

By default Kyverno only honours exceptions in its own namespace unless you configure the namespace it should watch, so check that setting when an exception seems ignored.

## Reports tell you what is really violating

Audit mode is only useful if somebody reads the result. Kyverno writes `PolicyReport` and `ClusterPolicyReport` objects, and Gatekeeper lists violations in the `status` of each constraint. Count them by policy and by namespace and send the top few to the team that owns each namespace.

```bash
kubectl get policyreport -A -o json | jq -r '.items[].results[]? | select(.result=="fail") | .policy' | sort | uniq -c | sort -rn | head
```

A report that nobody receives is a log file. Put the counts on the dashboard the teams already look at.

```diagram
title: Exceptions, audit mode and policy reports
node: p | Policy rule | 0 | 0 | Starts in audit. | Blocks too early. | security
node: r | Policy report | 1 | 0 | Counts violations. | Nobody reads it. | store
node: x | Exception object | 1 | 1 | Named, owned, expiring. | Never expires. | security
node: e | Enforce | 2 | 0 | Deny at admission. | Surprises teams. | service
edge: p | r
edge: r | x
edge: x | e
```

## Incident: Break glass that stayed open

> **Incident:** A team was blocked on a Friday and got a blanket exclusion for a whole namespace.

```console
$ kubectl get policyexception -A
NAMESPACE   NAME             AGE
billing     temp-allow-all   412d
(this is a simulated illustration, not a real incident)
(this is a simulated illustration, not a real incident)
```

The exception had no owner, no expiry and matched every pod in the namespace. A later privileged container went through unnoticed. The fix was to narrow the match to one workload, add an owner and an expiry, and run a weekly job that lists exceptions older than their expiry.

## Common mistakes

- Switching a rule straight to enforce with hundreds of existing violations.
- Excluding a whole namespace with a wildcard when one workload needed it.
- Granting exceptions with no owner, ticket or expiry date.
- Running audit mode for months without sending the reports to anyone.
- Editing the policy to pass instead of fixing the workload when the rule was right.

```quiz
Q: Why move a rule from audit to enforce only when the violation count is near zero?
+ Teams are not surprised by a failed deploy and the policy keeps its credibility
- It makes the policy run faster :: Audit and enforce cost about the same to evaluate, so speed does not change.
- Kubernetes refuses enforce while any violation exists :: Nothing in Kubernetes blocks that. It is a rollout choice you make.
- Reports are deleted once enforce is on :: Reports continue in enforce mode too, because they show what was blocked or still fails on existing objects.
> Enforcing with many existing violations causes surprise failures, and each one costs trust in the policy.

Q: A rule against privileged containers breaks the CNI agent in kube-system. What is the best first step?
+ Check whether the rule should be scoped to exclude that specific, trusted workload and record why
- Delete the policy :: That removes protection from every other namespace to help one workload.
- Switch the whole cluster to audit forever :: That gives up the guarantee for everything else.
- Run the CNI agent as a normal user :: Network agents often need elevated rights to do their job, so this would likely break networking.
> Narrow scoping in one reviewed place is better than weakening the rule everywhere.

Q: What makes an exception object safer than a verbal agreement?
+ It names the policy and workload, has an owner and an expiry, and can be reviewed and listed
- It is encrypted :: Encryption is not what makes it safe. Visibility and expiry are.
- It cannot be deleted :: It can be deleted like any object, which is how it should end.
- It applies to all clusters at once :: Exceptions apply where they are created, not everywhere automatically.
> Making exceptions visible, owned and time limited is the whole point.

Q: Audit mode is on but nothing improves. What is the most likely gap?
+ Nobody receives or acts on the policy reports
- Audit mode cannot detect violations :: It detects them and writes them to reports. That is its purpose.
- The policy language is wrong :: A wrong language would fail to load, not quietly do nothing.
- Kubernetes hides reports from users :: Reports are normal objects that anyone with access can list.
> Audit is a measurement, and a measurement needs a reader.
```

```cards
What are the three strengths for a Gatekeeper constraint? :: dryrun, warn and deny
What should every exception carry? :: An owner, a reason or ticket, a narrow match and an expiry
Where does Kyverno write audit results? :: PolicyReport and ClusterPolicyReport objects
Scope or exception first? :: Scope first. If the rule is aimed too widely, fix the rule
```
