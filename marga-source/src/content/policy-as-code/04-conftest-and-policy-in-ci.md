---
title: Conftest and policy in CI
minutes: 13
summary: Run the same Rego rules on Kubernetes YAML, Terraform plans and Dockerfiles in the pull request so problems are fixed before merge.
---

The cheapest time to fix a bad manifest is before it is merged. Conftest runs Rego policies against configuration files, so the pipeline can fail a pull request with a clear message and no cluster access.

## What you will learn

- What Conftest tests and how it finds files
- Writing deny and warn rules
- Testing Terraform plans as JSON
- Sharing a policy bundle between repositories
- Making failures useful to developers

## What Conftest does

Conftest loads files in formats such as YAML, JSON, HCL, Dockerfile and INI, converts them to a common structure, and evaluates your Rego against each one. Rules named `deny` fail the run, `warn` prints a warning, and `violation` is also supported. The exit code is what the pipeline uses.

## A policy for manifests

Put policies in a `policy` folder. This rule rejects containers that use the latest tag or have no tag at all.

```rego
package main

deny[msg] {
  input.kind == "Deployment"
  container := input.spec.template.spec.containers[_]
  not contains(container.image, ":")
  msg := sprintf("container %s must use a version tag", [container.name])
}

deny[msg] {
  input.kind == "Deployment"
  container := input.spec.template.spec.containers[_]
  endswith(container.image, ":latest")
  msg := sprintf("container %s must not use the latest tag", [container.name])
}
```

Run it in the repository root.

```console
$ conftest test deploy/ --policy policy/
FAIL - deploy/web.yaml - main - container web must not use the latest tag
1 test, 0 passed, 0 warnings, 1 failure, 0 exceptions
```

## Terraform plans

Policies on source HCL miss values that are only known at plan time. Produce a JSON plan and test that instead. In the plan, resource changes are listed under `resource_changes`.

```bash
terraform plan -out tfplan
terraform show -json tfplan > tfplan.json
conftest test tfplan.json --policy policy/terraform
```

```rego
package main

deny[msg] {
  rc := input.resource_changes[_]
  rc.type == "aws_s3_bucket_public_access_block"
  rc.change.after.block_public_acls == false
  msg := sprintf("%s must block public ACLs", [rc.address])
}
```

## Sharing policy

Do not copy policy between repositories. Publish a bundle to an OCI registry with `conftest push` and pull it with `conftest pull` or the `--update` flag, pinned to a version. One platform repository owns the rules, application repositories consume them, and a version bump is a pull request.

## Making failures useful

A developer who sees "policy violation" will ask for an exception. A message that names the resource, the rule and the fix will be followed. Add a link to a short doc in each message. Use `warn` for new rules for two weeks, then promote them to `deny`. Keep an exceptions file in the repository with an owner and an end date, reviewed in the same pull request.

## Testing the policy itself

Policies need tests too. Write `test_` rules with sample inputs, run `conftest verify`, and keep fixtures for objects that must pass and must fail. Run these tests in the policy repository so a rule change cannot break every pipeline silently.

```diagram
title: Conftest and policy in CI
node: pr | Pull request | 0 | 1 | Changes to YAML and Terraform. | Direct apply bypass. | process
node: ci | CI job | 1 | 1 | Runs conftest test. | Job optional. | service
node: b | Policy bundle | 1 | 2 | Versioned Rego in a registry. | Floating version. | store
node: r | Result | 2 | 1 | Pass, warn or fail with a message. | Vague message. | observe
edge: pr | ci
edge: b | ci
edge: ci | r
```

## Incident: A policy update that blocked every pipeline

> **Incident:** A shared bundle was updated and all pull requests failed with a syntax error.

```console
$ conftest test deploy/ --update oci://registry.example.com/policy:latest
Error: running test: load: loading policies: policy/main.rego:14: rego_parse_error: unexpected token
(this is a simulated illustration, not a real incident)
```

The pipelines pulled the latest bundle, which contained an untested change. The bundle is now versioned, the policy repository runs conftest verify before publishing, and consuming repositories pin a version and update it by pull request.

## Common mistakes

- Testing only source HCL and not the plan
- Pulling a policy bundle by a moving tag
- Messages that do not say what to change
- No tests for the policies themselves
- Making a new rule a hard failure on day one

```quiz
Q: What does a deny rule do in Conftest?
+ Makes the run fail
- Prints a warning only :: That is warn.
- Deletes the file :: No.
- Formats the file :: No.
> The pipeline uses the exit code.

Q: Why test the Terraform plan JSON instead of the HCL?
+ Some values are known only at plan time
- It is shorter :: Not the reason.
- HCL cannot be read :: It can be.
- The plan is encrypted :: No.
> The plan shows the resulting values.

Q: How should a shared policy bundle be consumed?
+ Pinned to a version
- By latest tag :: A bad update breaks everyone.
- By copy and paste :: It drifts.
- By email :: No.
> Update by pull request.

Q: What makes a failure message useful?
+ It names the resource, the rule and the fix
- It says policy violation :: Not enough.
- It is long :: Not the point.
- It hides the rule :: Unhelpful.
> Clear messages reduce exception requests.
```

```cards
Conftest :: Runs Rego policies against configuration files
deny :: A rule whose match fails the run
warn :: A rule whose match prints a warning only
conftest verify :: Runs tests written for the policies
Policy bundle :: Versioned policies pushed to a registry
```
