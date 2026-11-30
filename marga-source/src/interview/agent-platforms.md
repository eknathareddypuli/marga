## What is an AI agent and when would you not use one?
level: junior
An agent is a model in a loop that chooses actions, calls tools and reads results until a goal is met or a limit is hit. I avoid agents when the steps are known in advance, because a fixed workflow is cheaper, faster, easier to test and more predictable.

## How would you sandbox an agent that runs commands?
level: mid
I run it in a container or stronger isolation with only the project directory mounted, a network allow list, resource limits and a short lived narrow credential. I keep secrets out of the prompt and environment, use an allow list for risky actions, and test from inside that the boundary blocks what I expect.

## How do you run MCP servers safely for a company?
level: mid
I use an approved registry with pinned versions, a gateway that authenticates callers, applies policy and rate limits and logs every call, and per user identity through token exchange. I alert on changed tool descriptions, limit server egress and review community servers before they touch company data.

## How do you test an agent before release?
level: mid
I keep golden tasks with checkable success rules, grade both the outcome and the path taken, record traces, run each task several times and compare pass rates. The pipeline blocks a release when the rate drops or any safety task fails, and humans spot check any model based grader.

## What controls make an agent safe to run unattended?
level: senior
Budgets per run, tool and day, idempotent tools with capped retries, approval tiers where destructive actions show the exact call to a person, loop and drift detection, a tested kill switch and full logs. I also start with read only access and expand only as measured accuracy justifies it.

## How would you introduce agents into incident response?
level: senior
I start with read only triage that links its evidence and states what it did not check, package runbooks as tested skills, route changes through reviewed pull requests or small pre approved actions with limits, keep the incident commander in charge and measure time saved, accuracy, rework and cost.
