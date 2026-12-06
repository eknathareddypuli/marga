---
title: Rolling out models safely and measuring cost per token
minutes: 13
summary: Release a new model with shadow traffic, canaries and quality checks, and compute cost per token so you can compare models and hardware.
---

A new model changes answers, speed and cost together. Safe releases test all three on a small share of real traffic and compare them with the old model.

## What you will learn

- Shadow traffic and canaries for models
- Quality gates and golden sets
- Latency and error budgets for inference
- Cost per thousand tokens
- Rollback and versioned artifacts

## Release in stages

**Shadow traffic** sends a copy of real requests to the new model and discards its answers, so you can compare quality and latency without user impact. A **canary** then sends a small share of live traffic. Raise the share in steps with checks between them.

## Quality gates

Keep a **golden set** of prompts with expected properties, such as correct facts, valid format or safe refusals, and score both models on it. Add live signals such as thumbs down rate and escalations. A faster model that answers worse is not a win.

## Set budgets

Define targets for time to first token, tail latency and error rate for the service. A release that breaks the budget on the canary rolls back automatically.

## Cost per token

Divide the hourly cost of the GPUs by the tokens served in that hour, then report cost per thousand tokens. Compare models and hardware on that number at the same quality. Include idle time, because a GPU that waits for work still costs the same.

```diagram
title: Staged model release
node: shadow | Shadow traffic | 0 | 1 | Copies requests. | Doubles GPU use. | process
node: gold | Golden set | 1 | 1 | Scores quality. | Weak set misleads. | store
node: can | Canary share | 2 | 1 | Small live share. | Bad quality seen by users. | service
node: full | Full rollout | 3 | 1 | Everyone. | Slow rollback. | service
edge: shadow | gold
edge: gold | can
edge: can | full
```

## Incident: A cheaper model that answered worse

> **Incident:** Tickets rose after a faster model replaced the old one for everyone.

```console
$ kubectl get inferenceservice assistant -n ml
NAME READY PREV LATEST
assistant True 95 5
$ curl -s 'prometheus/api/v1/query?query=job:cost_per_1k_tokens'
{"data":{"result":[{"value":[1733300000,"0.42"]}]}}
(this is a simulated illustration, not a real incident)
```

A team replaced a model with a cheaper one after a speed test showed lower latency. They released it to all users. Answers about long documents were worse, tickets about wrong summaries rose for a week, and the rollback took a day because the old model had been scaled down. After that they added a golden set gate, ran shadow traffic first, and kept the old model warm during every rollout.

## Common mistakes

- Shipping a model on a speed test alone
- Scaling the old model down before the new one is proven
- Quoting cost per GPU hour without tokens served
- Using a golden set that does not reflect real prompts

```quiz
Q: What does shadow traffic do?
+ Sends copies of requests to a new model without affecting users
- Replaces the old model :: No.
- Deletes logs :: No.
- Encrypts weights :: No.
> You compare answers and speed with no user impact.

Q: What is a golden set?
+ Prompts with expected properties to score models
- A GPU type :: No.
- A cluster name :: No.
- A cache :: No.
> It checks quality before rollout.

Q: How do you compute cost per thousand tokens?
+ GPU cost per hour divided by tokens served that hour
- CPU count times two :: No.
- Image size divided by pods :: No.
- Node count only :: No.
> It ties spend to useful output.

Q: Why keep the old model warm during rollout?
+ You can switch back at once
- It saves money :: No.
- It helps DNS :: No.
- It loads faster :: No.
> Fast rollback needs the old capacity ready.
```

```cards
Shadow traffic :: Copies of requests sent to a new model
Golden set :: Prompts used to score quality
Cost per 1k tokens :: GPU cost divided by tokens served
Rollback :: Return traffic to the previous model
```
