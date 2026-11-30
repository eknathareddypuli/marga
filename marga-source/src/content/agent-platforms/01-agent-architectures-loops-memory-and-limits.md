---
title: Agent architectures: loops, memory and limits
minutes: 14
summary: Learn how an agent is built from a model, a loop, tools, memory and limits, and why each part needs an owner and a budget in production.
---

An agent is a program that lets a model decide the next step, call a tool, read the result and decide again. The model is only one part. The loop around it, the tools it may call, what it remembers and where it must stop are ordinary engineering, and they decide whether the agent is useful or expensive and dangerous.

## What you will learn

- The agent loop: observe, decide, act, check
- Workflows versus agents, and when a fixed workflow is better
- Context, memory and what to keep between steps
- Stop conditions: step, time, token and cost limits
- Who owns an agent in production

## The loop

Every agent runs the same cycle. It receives a goal and the current state, the model proposes an action such as calling a tool, the program runs that action, and the result is added to the context. The cycle repeats until the model says it is done or a limit is hit. Because the model chooses the path at run time, two runs of the same task can differ, which is why logging every step matters.

## Workflow or agent

A workflow is a fixed sequence that you wrote, with model calls at certain steps. An agent chooses its own steps. Use a workflow when you know the steps in advance, because it is cheaper, faster and easier to test. Use an agent only when the path really depends on what is found along the way, such as investigating an unfamiliar failure. Many good systems are a workflow with one small agent inside.

## Context and memory

The context window is the agent's short term memory and it is limited. Long tasks fill it with tool output, so the program must trim, summarise or move older results into files. Longer term memory is data stored outside the model, such as notes, a task list or a vector index, which the agent reads when needed. Treat remembered text as untrusted input, because anything written there can later influence decisions.

## Limits and stop conditions

An agent without limits can loop for hours and spend a large bill. Set a maximum number of steps, a time limit, a token or cost budget and a rule for repeated identical calls. When a limit is reached the agent should stop and report what it did and what is left, not guess. These limits are part of the design, and they should be visible in configuration, not hidden in a prompt.

## Ownership

Give each agent an owner, a purpose, a list of tools and a way to switch it off. Record which model version, prompt and tools produced each run. When something goes wrong at two in the morning, the on call engineer needs the same facts they would want for any service: what it is, what it can touch and how to stop it.

```diagram
title: Agent architectures: loops, memory and limits
node: goal | Goal and state | 0 | 1 | Task and context. | Vague goal. | client
node: model | Model decision | 1 | 1 | Proposes the next action. | Wrong or looping. | process
node: tool | Tool call | 2 | 1 | Runs the action. | Side effects. | external
node: mem | Memory and context | 3 | 1 | Keeps results. | Overflow or poison. | store
node: limit | Limits and logs | 1 | 2 | Stops and records. | Missing limits. | observe
edge: goal | model
edge: model | tool
edge: tool | mem
edge: mem | model
edge: model | limit
```

## Incident: An agent that would not stop

> **Incident:** A support agent was asked to find the cause of a slow report and kept calling the same search tool with slightly different words for six hours.

```console
$ grep -c "tool_call" /var/log/agent/run-2291.log
4812
$ grep "stop_reason" /var/log/agent/run-2291.log | tail -1
stop_reason=budget_not_configured
(this is a simulated illustration, not a real incident)
```

The run had no step or cost limit, and the search tool returned plenty of partial results, so the model always found something new to try. The bill for one run was larger than a normal week. The team added a step limit, a cost cap per run and a rule that three similar calls in a row end the run with a summary. They also added the run count to the weekly review.

## Common mistakes

- Using an agent where a fixed workflow would do
- Letting the context grow with raw tool output
- Trusting stored memory as if it were verified
- Running with no step, time or cost limit
- Having no owner or off switch for the agent

```quiz
Q: When is a fixed workflow better than an agent?
+ The steps are known in advance
- Every task is new :: That is when an agent helps.
- You want less logging :: Logging stays important.
- The model is large :: Size does not decide it.
> Known steps are cheaper, faster and easier to test than a model choosing them.

Q: Why set a step and cost limit?
+ To stop runaway loops and bills
- To make answers longer :: No.
- To hide tool calls :: Limits do not hide anything.
- To train the model :: Limits do not train it.
> Without limits, an agent that keeps finding new things to try can run for hours.

Q: How should stored memory text be treated?
+ As untrusted input that may influence decisions
- As verified truth :: Anyone who can write it can steer later runs.
- As code to run :: It is only data.
- As a secret :: It is not necessarily secret.
> Memory can be written by earlier runs or by users, so it needs the same care as other input.

Q: What belongs in the record of each run?
+ Model version, prompt, tools and every step taken
- Only the final answer :: You cannot debug that.
- Only the cost :: Cost alone does not explain behaviour.
- Nothing, for privacy :: Logs can be protected and still kept.
> The on call engineer needs the facts that produced a run to explain it later.
```

```cards
Agent loop :: Cycle where a model chooses an action, a tool runs it and the result is fed back
Workflow :: A fixed sequence of steps you wrote, with model calls inside
Context window :: The limited text the model can see at once
Run budget :: Limits on steps, time and cost for one agent run
```
