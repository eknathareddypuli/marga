---
title: Evaluating quality, offline and online
minutes: 13
summary: Build a small test set, run it on every change, sample live traffic, and understand the limits of using a model to grade a model.
---

You cannot improve what you cannot score. Evaluation turns the vague question of whether answers are good into numbers you can compare before and after a change.

## What you will learn

- A golden set of cases
- Regression evaluation on every change
- Scoring methods and their limits
- Sampling live traffic
- Drift and what to do about it

## Start with a golden set

Collect fifty to a few hundred real questions with a note on what a good answer must contain. Include easy cases, hard cases, edge cases and past failures. Keep it versioned like code. It does not need to be large to be useful; it needs to be real and kept up to date.

## Run it on every change

Any change to a prompt, a model version, retrieval settings or a tool can alter answers. Run the golden set in the pipeline and compare scores with the last good run. Block a release when a score drops past an agreed margin, just as you would for a failing test.

## Ways to score

Exact checks work for structured output: valid JSON, required fields, a correct number. For free text, use rules, reference answers, a human review, or a second model as a judge. A **model judge** is fast but can favour long answers, its own style or the first option, so calibrate it against human scores and use it for trends, not for single decisions.

## Sample live traffic

Offline sets miss what real users ask. Sample a small share of production requests, redact them, and score them the same way. Add the failures you find back into the golden set, so the set grows from real incidents.

## Drift

Quality can fall without a deploy: a provider updates a model, your documents change, or users ask new things. Track scores over time, alert on a sustained drop, and pin model versions where the provider allows it so changes happen when you choose.

```diagram
title: Evaluating quality, offline and online
node: g | Golden set | 0 | 0 | Real cases. | Stale set. | store
node: c | Change | 1 | 0 | Prompt or model. | Untested. | service
node: s | Score | 2 | 0 | Compared. | Guessed. | security
node: l | Live sample | 3 | 0 | New cases. | Blind. | service
edge: g | c
edge: c | s
edge: s | l
```

## Incident: The model upgrade that hurt

> **Incident:** A provider moved an alias to a newer model and answers about refunds got worse.

```console
$ eval run --set golden-v12
refund_policy: 0.91 -> 0.63
format_valid: 0.99 -> 0.97
(this is a simulated illustration, not a real incident)
(this is a simulated illustration, not a real incident)
```

The team pinned to a dated model version, ran the golden set before moving, and found the refund cases dropped sharply. They adjusted the prompt for the new model and moved on a day they chose, instead of finding out from users.

## Common mistakes

- Judging quality by trying three prompts by hand.
- Using one model as the only judge with no human calibration.
- A golden set that never grows.
- Using an alias that changes the model silently.
- Testing only easy cases.

```quiz
Q: What goes into a good golden set?
+ Real questions with notes on a good answer, including hard cases and past failures
- Only easy questions :: They hide the failures that matter.
- Random text :: It does not reflect real use.
- The model own answers as truth :: That tests nothing.
> Realistic and varied cases give a useful signal.

Q: When should the golden set run?
+ On every change to a prompt, model, retrieval or tool
- Only once a year :: Changes can break answers at any time.
- Only after an outage :: Too late to prevent harm.
- Never in the pipeline :: Then regressions ship unseen.
> Treat it like a test suite.

Q: What is a risk of using a model as a judge?
+ It can favour long answers or its own style, so it needs calibration
- It is always perfect :: It has known biases.
- It cannot read text :: It can, but imperfectly.
- It removes the need for any data :: You still need good test cases.
> Calibrate against human scores and use it for trends.

Q: How do you reduce surprise from provider model updates?
+ Pin a specific model version and test before moving
- Always use the newest alias :: The behaviour may change without notice.
- Disable evaluation :: You lose your safety net.
- Ask users to report problems :: That is slow and costly.
> You choose when the change happens.
```

```cards
Golden set? :: A versioned set of real cases with expected qualities
Model judge risk? :: Bias toward length or its own style
Drift? :: Quality falling without a deploy
Pin a model why? :: So changes happen when you choose
```
