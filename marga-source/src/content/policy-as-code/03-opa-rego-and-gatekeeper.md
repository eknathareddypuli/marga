---
title: OPA, Rego and Gatekeeper
minutes: 15
summary: Read and write Rego rules, and enforce them in Kubernetes with Gatekeeper constraint templates and constraints.
---

Open Policy Agent, or OPA, is a general purpose policy engine. You give it data and a question, and it answers using rules written in Rego. Gatekeeper wraps OPA so the question is "may this Kubernetes object be admitted".

## What you will learn

- How Rego rules, input and data fit together
- Writing a deny rule with a clear message
- Gatekeeper templates and constraints
- Audit and dry run before enforcing
- Testing Rego with opa test

## Rego in one page

A Rego policy is a set of rules. A rule is true when every line in its body is true. The request is available as `input`, and a rule named `violation` or `deny` collects messages. Rego is declarative, so you describe what a bad object looks like and the engine finds all the matches.

```rego
package k8s.requiredlabels

violation[{"msg": msg}] {
  required := {"team", "cost-center"}
  provided := {label | input.review.object.metadata.labels[label]}
  missing := required - provided
  count(missing) > 0
  msg := sprintf("missing labels: %v", [missing])
}
```

Read it top to bottom. The set `required` is what you demand, `provided` is a set comprehension of the labels present, and `missing` is the difference. If anything is missing, the rule produces a message.

## Gatekeeper: template and constraint

Gatekeeper splits a policy in two. A **ConstraintTemplate** holds the Rego and defines a new constraint kind. A **Constraint** is an instance that says which objects it applies to and with which parameters. This lets a platform team publish templates while each team tunes constraints.

```yaml
apiVersion: templates.gatekeeper.sh/v1
kind: ConstraintTemplate
metadata:
  name: k8srequiredlabels
spec:
  crd:
    spec:
      names:
        kind: K8sRequiredLabels
      validation:
        openAPIV3Schema:
          type: object
          properties:
            labels:
              type: array
              items:
                type: string
  targets:
    - target: admission.k8s.gatekeeper.sh
      rego: |
        package k8srequiredlabels
        violation[{"msg": msg}] {
          provided := {label | input.review.object.metadata.labels[label]}
          required := {label | label := input.parameters.labels[_]}
          missing := required - provided
          count(missing) > 0
          msg := sprintf("missing labels: %v", [missing])
        }
```

```yaml
apiVersion: constraints.gatekeeper.sh/v1beta1
kind: K8sRequiredLabels
metadata:
  name: pods-need-team
spec:
  enforcementAction: dryrun
  match:
    kinds:
      - apiGroups: [""]
        kinds: ["Pod"]
  parameters:
    labels: ["team"]
```

## Enforcement actions

The field **enforcementAction** is `dryrun` to record only, `warn` to let the request through with a warning, or `deny` to block. Gatekeeper audits existing objects on a timer and lists violations in the constraint status. Start with dryrun, read the violations, then move to warn and finally deny.

## Testing and operating

Rego is code, so test it. Write `test_` rules next to the policy and run `opa test`. Keep sample objects that should pass and fail in the repository. In the cluster, run several controller replicas, set the webhook failure policy on purpose, and exclude system namespaces. A policy that cannot be evaluated either blocks everything or allows everything, so decide which is safer for each webhook.

## Choosing between Rego and Kyverno

Rego is more expressive and works outside Kubernetes, but it has a learning curve and is harder to read for newcomers. If your needs are labels, images and security contexts, YAML based rules are easier to teach. If you need joins across objects or the same rules for Terraform plans, Rego pays off.

```diagram
title: OPA, Rego and Gatekeeper
node: t | ConstraintTemplate | 0 | 1 | Rego and a new kind. | Untested Rego. | security
node: c | Constraint | 1 | 1 | Scope and parameters. | Too broad a match. | process
node: g | Gatekeeper webhook | 2 | 1 | Evaluates each request. | Failure policy unclear. | service
node: a | Audit results | 3 | 1 | Lists existing violations. | Not reviewed. | observe
edge: t | c
edge: c | g
edge: g | a
```

## Incident: The webhook that allowed everything

> **Incident:** Gatekeeper pods crashed during an upgrade and unlabeled workloads were admitted for two hours.

```console
$ kubectl get validatingwebhookconfiguration gatekeeper-validating-webhook-configuration -o jsonpath='{.webhooks[0].failurePolicy}'
Ignore
(this is a simulated illustration, not a real incident)
```

The failure policy was Ignore, so when the controller was down every request was allowed. The team kept Ignore for namespaces that must always deploy, switched critical rules to Fail with three replicas and a disruption budget, and added an alert on webhook errors.

## Common mistakes

- Going to deny without a dryrun period
- One controller replica and no disruption budget
- Rego with no tests
- A failure policy nobody chose on purpose
- Constraints that match every namespace including system ones

```quiz
Q: What does a ConstraintTemplate contain?
+ The Rego and the definition of a new constraint kind
- The list of nodes :: No.
- A secret :: No.
- A dashboard :: No.
> Templates define the rule, constraints apply it.

Q: Which enforcementAction records without blocking?
+ dryrun
- deny :: It blocks.
- allow :: Not a value.
- delete :: Not a value.
> Use dryrun first, then warn, then deny.

Q: What is input in a Gatekeeper policy?
+ The admission request being evaluated
- The cluster log :: No.
- The Helm values :: No.
- The node list :: No.
> Rego reads the object from input.review.object.

Q: What happens with failurePolicy Ignore when the webhook is down?
+ Requests are allowed
- Requests are blocked :: That is Fail.
- The cluster stops :: No.
- Pods restart :: No.
> Choose Ignore or Fail on purpose.
```

```cards
Rego :: The declarative policy language of OPA
ConstraintTemplate :: Defines a constraint kind and its Rego
Constraint :: An instance of a template with scope and parameters
dryrun :: Record violations without blocking
failurePolicy :: What the API server does when the webhook is unreachable
```
