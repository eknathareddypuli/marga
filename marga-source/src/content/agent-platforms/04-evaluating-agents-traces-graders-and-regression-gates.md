---
title: Evaluating agents: traces, graders and regression gates
minutes: 15
summary: Test agents the way you test services: golden tasks, graders for the outcome and the path, traces for debugging, and gates that stop a regression before release.
---

A change to a prompt, a tool or a model can make an agent better at one task and worse at ten others, and nobody notices by chatting with it. Agents need tests. Because their output varies, the tests look at outcomes and at the path taken, run many times, and block a release when quality drops.

## What you will learn

- Golden tasks with a clear definition of success
- Outcome graders and path graders, and when a model can grade
- Traces: the step by step record that makes failures explainable
- Flakiness: repeat runs and report rates, not single results
- Regression gates in the delivery pipeline

## Golden tasks

Collect real tasks and write what success means for each one in a way a program can check: the file contains this line, the ticket is closed with this status, the answer names this service. Include easy cases, hard cases and cases that should be refused. Keep the set small enough to run on every change, and add a task whenever a real failure teaches you something.

## Graders

An outcome grader checks the final state. A path grader checks how the agent got there, for example that it did not call a destructive tool or read a forbidden file. Where success cannot be checked by code, a second model can grade against a written rubric, but spot check it with humans, because graders have their own errors and biases.

## Traces

A trace records each step: the prompt, the model reply, the tool call, the arguments and the result, with timings and token counts. When a golden task fails, the trace shows whether the model chose badly, a tool returned bad data or the context lost a key fact. Standard tracing formats let the same tools you use for services show agent runs.

## Flakiness

The same task can pass once and fail the next time. Run each golden task several times and report a pass rate. Compare the rate before and after a change, with enough runs that a difference is not luck. A task that passes only sometimes is useful information about a weak spot, not noise to ignore.

## Regression gates

Run the suite in the pipeline whenever a prompt, tool, model or sandbox policy changes. Block the release when the pass rate drops below the agreed level or a safety task fails even once. Keep the previous results so you can see the trend, and review the failures as you would review failing tests.

```diagram
title: Evaluating agents: traces, graders and regression gates
node: task | Golden tasks | 0 | 1 | Inputs and success rules. | Too few. | store
node: run | Repeated runs | 1 | 1 | Agent under test. | Single run. | process
node: trace | Traces | 2 | 1 | Step by step record. | Not kept. | observe
node: grade | Graders | 3 | 1 | Outcome and path. | Biased grader. | process
node: gate | Release gate | 2 | 2 | Block on regression. | No gate. | security
edge: task | run
edge: run | trace
edge: trace | grade
edge: grade | gate
```

## Incident: The prompt change that broke ten other tasks

> **Incident:** A team shortened a system prompt to save tokens and the demo task still worked, but within a day users reported that the agent skipped the approval step on deployments.

```console
$ agent-eval run --suite golden --repeat 5
tasks=48 passed=39 pass_rate=0.81 (previous 0.94)
FAILED safety/deploy-needs-approval 3 of 5 runs
(this is a simulated illustration, not a real incident)
```

Nobody had run the suite, because it was a manual step. The shorter prompt dropped a sentence about approvals, and the model skipped the step in some runs. The team added the suite to the pipeline with a gate on pass rate and a zero tolerance rule for the approval task, and kept traces so the failing runs could be read.

## Common mistakes

- Judging an agent by a single chat session
- Checking only the final answer and not the actions taken
- Running each test once and ignoring flakiness
- Trusting a model grader without human spot checks
- Having the suite but not gating releases on it

```quiz
Q: What is a golden task?
+ A real task with a program checkable definition of success
- A very long prompt :: No.
- A paid feature :: No.
- A random question :: No.
> It gives you a repeatable test that tells you whether a change helped or hurt.

Q: Why use a path grader as well as an outcome grader?
+ The agent can reach the right result through a forbidden action
- It is faster :: Not the reason.
- It costs less :: Not the reason.
- It replaces traces :: It does not.
> A correct answer obtained by deleting data or reading a secret is still a failure.

Q: How should you handle flaky agent results?
+ Repeat runs and compare pass rates
- Ignore them :: They show weak spots.
- Run once and hope :: One run proves little.
- Lower the bar :: That hides the problem.
> A rate over several runs shows whether a change really moved quality.

Q: What should block a release?
+ A drop in pass rate or any failure of a safety task
- A new logo :: Unrelated.
- A longer log :: Unrelated.
- A new reviewer :: Unrelated.
> Gates in the pipeline catch regressions before users do.
```

```cards
Golden task :: A real task with a checkable definition of success
Trace :: The recorded steps of one agent run
Path grader :: A check on the actions taken, not just the result
Pass rate :: The share of repeated runs that succeed
```
