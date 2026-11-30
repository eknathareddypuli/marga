---
title: Agent reliability: budgets, approvals and kill switches
minutes: 14
summary: Make agents safe to run unattended with timeouts, retries that cannot repeat harm, human approval for risky steps, rate limits and a kill switch that works fast.
---

Agents fail in ways ordinary services do not: they can retry a harmful action, argue themselves into a bigger action or keep going after a tool starts returning errors. Reliability work for agents adds budgets, safe retries, approval gates and a way to stop everything quickly, on top of the usual timeouts and alerts.

## What you will learn

- Timeouts, retries and idempotent tools
- Budgets and rate limits per run, user and day
- Approval tiers: read, change and destructive
- Loop and drift detection
- Kill switches and how to test them

## Safe retries

Retrying a read is harmless. Retrying a write can create duplicates or double the damage. Make tools idempotent where you can, for example by passing a request identifier that the tool uses to ignore repeats. Return clear error types so the agent can tell a temporary failure from a refusal, and cap the number of retries so a failing tool does not become a loop.

## Budgets and rate limits

Set limits at several levels: steps and cost per run, calls per minute per tool, and total spend per user and per day. When a limit is hit the agent stops and reports. Per tool limits protect downstream systems from a burst of calls, and daily limits turn a bug into a bounded cost instead of an open ended one.

## Approval tiers

Classify tools. Read only tools run freely. Tools that change state in a reversible way can run but are logged and reported. Destructive or irreversible tools, such as deleting data, changing production or spending money, wait for a person who sees the exact action and arguments, not a summary written by the model. Approvals expire so an old yes cannot be reused.

## Detecting loops and drift

Watch for the same call repeated, growing context with no progress, and tool error rates rising during a run. When detected, stop the run and hand over with a summary. Across runs, watch averages such as steps per task and cost per task, because a slow drift often shows up there before users complain.

## Kill switches

You need a way to stop one run, all runs of an agent, or a single tool, quickly and without a deploy. Make it a configuration flag checked before every tool call, with the authority to flip it given to the on call engineer. Practise it in a game day, because an untested switch often turns out to be unreachable when needed.

```diagram
title: Agent reliability: budgets, approvals and kill switches
node: run | Agent run | 0 | 1 | Steps and tools. | Loops. | process
node: limit | Budgets and limits | 1 | 1 | Steps, cost, rate. | Too high. | security
node: appr | Approval gate | 2 | 1 | Human sees action. | Rubber stamp. | security
node: tool | Idempotent tool | 3 | 1 | Safe to repeat. | Duplicates. | external
node: kill | Kill switch | 1 | 2 | Stops runs fast. | Untested. | observe
edge: run | limit
edge: limit | appr
edge: appr | tool
edge: run | kill
```

## Incident: The retry that created three hundred tickets

> **Incident:** An incident agent called a ticket tool, received a timeout, retried and created a new ticket each time, because the tool had no request identifier.

```console
$ ticketctl list --created-by incident-agent --since 1h | wc -l
312
$ agentctl kill --agent incident-agent
agent incident-agent disabled (kill switch on)
(this is a simulated illustration, not a real incident)
```

The timeout hid the fact that the first ticket had been created. With no idempotency key and no retry limit, the agent made a ticket each time it hoped for a success. The on call engineer used the kill switch within two minutes, and the team closed the duplicates. Later the tool accepted a request identifier, retries were capped at three, and creating tickets in bulk needed approval.

## Common mistakes

- Retrying write tools without an idempotency key
- Having limits per run but none per day
- Showing approvers a model written summary instead of the exact action
- Never practising the kill switch
- Ignoring slow drift in steps and cost per task

```quiz
Q: Why should write tools be idempotent?
+ So a repeated call does not repeat the effect
- To make them faster :: Not the reason.
- To avoid logs :: Logs are still needed.
- To skip approvals :: Unrelated.
> Retries are normal, and an idempotent tool makes them safe.

Q: What should an approver see?
+ The exact action and its arguments
- Only a friendly summary :: The summary may hide detail.
- Nothing, just a button :: That is a rubber stamp.
- Only the cost :: Not enough.
> People can only judge what they can see, so show the real call.

Q: Why add daily limits as well as per run limits?
+ They bound the damage of a bug that runs many times
- They improve answers :: They do not.
- They reduce logging :: They do not.
- They replace approvals :: They do not.
> Per run limits do not stop many runs, daily limits do.

Q: What makes a kill switch trustworthy?
+ It is checked before every tool call and practised in game days
- It needs a code deploy :: Too slow.
- Only one person knows it :: Too fragile.
- It is documented only :: Untested switches fail.
> A flag the on call engineer can flip fast, and has tried, is one you can rely on.
```

```cards
Idempotent tool :: A tool where repeating a call has no extra effect
Approval tier :: A class of actions with a defined level of human review
Kill switch :: A flag that stops runs or tools immediately
Drift :: A slow change in agent behaviour across runs
```
