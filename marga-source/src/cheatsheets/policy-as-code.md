---
title: Policy as code
summary: Where rules run, Kyverno and Gatekeeper objects, Conftest commands and a safe rollout ladder.
module: policy-as-code
---

## Where a rule can run

| Point | Tool | Strength |
|-------|------|----------|
| Pull request | Conftest, kyverno CLI | Cheap and fast feedback |
| Admission | Kyverno, Gatekeeper, ValidatingAdmissionPolicy | Nothing bad is stored |
| Audit | Reports and constraint status | Finds drift in live objects |

## Rule types

| Type | What it does |
|------|--------------|
| validate | Accept or reject an object |
| mutate | Change an object on the way in |
| generate | Create a related object |

## Commands

| Job | Command |
|-----|---------|
| Test a Conftest policy | `conftest test deploy/ --policy policy/` |
| Test policies themselves | `conftest verify --policy policy/` |
| Run Rego unit tests | `opa test policies/ -v` |
| Run Kyverno tests | `kyverno test policies/` |
| Read audit results | `kubectl get policyreport -A` |

## Rollout ladder

| Step | Setting |
|------|---------|
| 1 | Audit or dryrun, read the report |
| 2 | Warn the developer |
| 3 | Enforce for new objects |
| 4 | Enforce everywhere, exceptions expire |

## Handy commands

```bash
kubectl get clusterpolicy
```

```bash
kubectl get constraints
```

```bash
kubectl get validatingadmissionpolicy
```

## Rollout warnings

> **Warning:** Start every new rule in audit mode. Enforcing a rule that existing workloads break stops deployments and teaches people to bypass policy.

> **Warning:** Exceptions need an owner and an expiry date. An exception without an expiry becomes a permanent hole.

> **Warning:** A policy engine that fails closed can block the cluster during its own outage. Decide the failure policy and exclude system namespaces on purpose.

> **Warning:** Test policies with real manifests in CI before you merge them. A wrong rule is a production change.

## More commands

```bash
kubectl get clusterpolicy
```

```bash
kubectl get constrainttemplates
```

```bash
kubectl get policyreport -A
```
