---
title: Kyverno: validate, mutate and generate
minutes: 14
summary: Write Kyverno policies in YAML that block bad pods, add safe defaults and create default objects for new namespaces.
---

Kyverno policies are Kubernetes resources, so you write, review and apply them like any manifest. You describe which objects to match and what must be true of them, and Kyverno does the rest.

## What you will learn

- The shape of a ClusterPolicy
- Validate rules with patterns
- Mutate rules and generate rules
- Audit mode and policy reports
- Exceptions with an owner

## A policy has rules

A **ClusterPolicy** holds one or more rules. Each rule has a **match** block that selects kinds, namespaces or labels, optional **exclude** and **preconditions**, and an action. The field **validationFailureAction** is set to Audit to record only, or Enforce to block. The message you write is what the developer sees, so name the fix.

## A validate example

This rule rejects pods whose containers may run as root. The pattern says what a valid object looks like.

```yaml
apiVersion: kyverno.io/v1
kind: ClusterPolicy
metadata:
  name: require-run-as-nonroot
spec:
  validationFailureAction: Audit
  background: true
  rules:
    - name: run-as-non-root
      match:
        any:
          - resources:
              kinds: [Pod]
      validate:
        message: "Containers must set runAsNonRoot to true."
        pattern:
          spec:
            containers:
              - securityContext:
                  runAsNonRoot: true
```

## A mutate example

A mutate rule can set a safe default so developers get it without asking. This one adds a seccomp profile to pods that do not set one. The plus sign in parentheses means "add only if missing". Mutation happens before validation, so a later validate rule sees the result.

```yaml
apiVersion: kyverno.io/v1
kind: ClusterPolicy
metadata:
  name: add-default-seccomp
spec:
  rules:
    - name: set-seccomp
      match:
        any:
          - resources:
              kinds: [Pod]
      mutate:
        patchStrategicMerge:
          spec:
            securityContext:
              +(seccompProfile):
                type: RuntimeDefault
```

## A generate example

Generate rules react to an event and create another object. The classic one gives every new namespace a default deny network policy. Because the policy synchronizes, deleting the generated object brings it back.

```yaml
apiVersion: kyverno.io/v1
kind: ClusterPolicy
metadata:
  name: default-deny
spec:
  rules:
    - name: deny-all-ingress
      match:
        any:
          - resources:
              kinds: [Namespace]
      generate:
        apiVersion: networking.k8s.io/v1
        kind: NetworkPolicy
        name: default-deny
        namespace: "{{request.object.metadata.name}}"
        synchronize: true
        data:
          spec:
            podSelector: {}
            policyTypes: [Ingress]
```

## Reports and exceptions

In Audit mode Kyverno writes PolicyReport objects you can read with kubectl or send to a dashboard. For a workload that must break a rule, use a **PolicyException** that names the policy, the rule and the resource, and put the owner and the end date in the annotations. Review the list every month.

## Operating Kyverno

Run three replicas of the admission controller, set resource requests, and exclude the kube-system and Kyverno namespaces so a bad rule cannot lock you out of fixing it. Alert when webhook latency or the failure rate rises, because a slow policy engine slows every deploy.

```diagram
title: Kyverno: validate, mutate and generate
node: pol | ClusterPolicy | 0 | 1 | Match, preconditions and an action. | Rule too broad. | security
node: adm | Admission controller | 1 | 1 | Validates and mutates requests. | Only one replica. | service
node: obj | Pod or Namespace | 2 | 0 | The object being applied. | Missing fields. | process
node: rep | PolicyReport | 2 | 2 | Audit results per object. | Never read. | observe
edge: pol | adm
edge: obj | adm
edge: adm | rep
```

## Incident: Pods running as root after an upgrade

> **Incident:** A validate rule missed init containers, and a vulnerable image ran as root for a week.

```console
$ kubectl get policyreport -A | head -3
NAMESPACE   NAME                  PASS   FAIL   WARN
shop        cpol-run-as-nonroot   9      1      0
(this is a simulated illustration, not a real incident)
```

The audit report showed a failure that the rule pattern did not cover, because it only matched containers. The pattern was extended to initContainers and ephemeralContainers, and a test with a bad pod was added to the policy repository.

## Common mistakes

- Matching containers but not init containers
- Enforcing before reading the policy report
- Mutating without recording what changed
- Excluding too many namespaces
- Running a single admission replica

```quiz
Q: Which field chooses between block and report only?
+ validationFailureAction
- match :: It selects objects.
- preconditions :: It narrows rules.
- generate :: It creates objects.
> Audit records, Enforce blocks.

Q: Which rule type creates a default network policy for a new namespace?
+ generate
- validate :: It rejects.
- mutate :: It changes the same object.
- exclude :: It skips objects.
> Generate creates another object.

Q: What records violations in audit mode?
+ PolicyReport
- Events only :: Not structured.
- The node log :: Not the place.
- A ConfigMap :: Not used.
> Reports can be queried with kubectl.

Q: Why exclude kube-system and the policy namespace?
+ A bad rule cannot lock you out of fixing it
- It is faster :: Minor.
- They have no pods :: They have many.
- RBAC requires it :: No.
> Keep a way to repair mistakes.
```

```cards
ClusterPolicy :: A cluster wide Kyverno policy
PolicyException :: A recorded, time limited exception
PolicyReport :: Audit results stored as objects
preconditions :: Extra tests before a rule applies
synchronize :: Keep a generated object in sync
```
