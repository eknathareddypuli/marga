## The rule that blocked a hotfix
level: mid
A new rule went straight to enforce and rejected the on call fix.

```text
$ kubectl apply -f hotfix.yaml
Error from server: admission webhook "validate.kyverno.svc" denied the request: require-labels: label team is required
```
? What should have happened before enforcement?
+ Run the rule in audit mode and read the report first
- Delete the rule after the incident
- Enforce on every cluster at once
why: Audit shows what a rule would block, so surprises are found before they stop a release.

## Root pods after an upgrade
level: mid
A validate rule did not cover init containers, so a vulnerable image ran as root.

```text
$ kubectl get policyreport -A | head -3
NAMESPACE   NAME                  PASS   FAIL   WARN
shop        cpol-run-as-nonroot   9      1      0
```
? What is the right fix for the rule?
+ Extend the pattern to init and ephemeral containers and add a failing test pod
- Exclude the namespace from the policy
- Switch the policy to mutate only
why: A rule must cover every place the field can appear, and a test pod keeps it that way.

## The webhook that allowed everything
level: senior
Gatekeeper pods crashed during an upgrade and unlabeled workloads were admitted for two hours.

```text
$ kubectl get validatingwebhookconfiguration gatekeeper-validating-webhook-configuration -o jsonpath='{.webhooks[0].failurePolicy}'
Ignore
```
? What change reduces this risk?
+ Use failure policy Fail for critical rules with three replicas and a disruption budget
- Keep Ignore everywhere
- Run a single replica to save cost
why: A webhook that is down either allows or blocks everything, so choose on purpose and keep it highly available.

## The policy update that broke every pipeline
level: mid
A shared policy bundle was updated and all pull requests failed with a syntax error.

```text
$ conftest test deploy/ --update oci://registry.example.com/policy:latest
Error: running test: load: loading policies: policy/main.rego:14: rego_parse_error: unexpected token
```
? How should repositories consume the bundle?
+ Pin a version and update it by pull request after conftest verify passes
- Pull the latest tag on every run
- Copy the files into each repository
why: Pinned versions limit the blast radius of a bad policy change.

## Exceptions that never expired
level: senior
An audit found 140 policy exceptions and most had no owner.

```text
$ kubectl get policyexception -A --no-headers | wc -l
140
```
? What process fixes this?
+ Require an owner and an end date on every exception and review the list monthly
- Delete all exceptions at once
- Stop recording exceptions
why: Dated and owned exceptions stay visible and shrink over time.
