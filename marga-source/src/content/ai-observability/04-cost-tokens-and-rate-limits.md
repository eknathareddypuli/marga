---
title: Cost, tokens and rate limits
minutes: 12
summary: Attribute spend to features and customers, set budgets and alerts, use caching and routing wisely, and handle 429 responses without making things worse.
---

AI features turn usage straight into spend. A small change in a prompt, a longer context or a retry loop can double a bill, so cost needs the same care as latency.

## What you will learn

- Where cost comes from
- Attribution by feature and customer
- Budgets and alerts
- Reducing tokens safely
- Rate limits and backoff

## Where the money goes

Cost is roughly tokens times price, and tokens come from the prompt, the retrieved context, the conversation history and the answer. Long histories and large retrieved passages are the most common hidden costs because they are sent on every call.

## Attribute it

Tag each call with the feature, the model and the customer or tenant. A bill that says one number for the month tells you nothing; a breakdown shows that one internal tool uses forty percent. Attribution also lets you price features and spot an abusive account.

## Set budgets and alert on rate of change

Set a daily budget per feature and alert when spend is on course to pass it, not only after it does. Alert on tokens per request too, because a prompt that grows slowly is easy to miss. Put a hard cap on any automated loop.

## Cut tokens without cutting quality

Trim history to what matters, retrieve fewer and better passages, use prompt caching for large repeated prefixes, and send easy requests to a smaller model. Measure quality with your golden set after each change, since savings that hurt answers are not savings.

## Rate limits and retries

When a provider returns 429, wait before retrying, using exponential backoff with random jitter, and respect any retry hint in the response. Cap the number of retries and queue work that is not urgent. Immediate retries from many workers make the limit worse.

```text
attempt 1: wait 1s +- jitter
attempt 2: wait 2s +- jitter
attempt 3: wait 4s +- jitter
give up and return a clear error
```

```diagram
title: Cost, tokens and rate limits
node: t | Tokens | 0 | 0 | Counted. | Hidden. | service
node: a | Attribution | 1 | 0 | Per feature. | One total. | store
node: b | Budget | 2 | 0 | Alerts early. | Late. | security
node: r | Backoff | 3 | 0 | Jittered. | Storms. | service
edge: t | a
edge: a | b
edge: b | r
```

## Incident: The retry storm

> **Incident:** After a provider slowdown, spend tripled in an hour and the rate limit got worse.

```console
$ grep -c "429" worker.log
9822
$ grep -c "retry attempt" worker.log
58110
(this is a simulated illustration, not a real incident)
(this is a simulated illustration, not a real incident)
```

Workers retried immediately and without a cap, so every failure turned into five more calls. Exponential backoff with jitter, a retry cap and a queue for non urgent jobs brought spend and errors back to normal.

## Common mistakes

- Looking at one monthly total with no breakdown.
- Sending the whole conversation history on every call.
- Retrying 429 responses immediately.
- No cap on retries or on automated loops.
- Cutting tokens without re-running evaluation.

```quiz
Q: Why attribute cost by feature and customer?
+ To see where spend comes from and price or limit it
- To hide costs :: Attribution reveals costs.
- To avoid counting tokens :: Counting is still needed.
- To speed up the model :: It has no effect on speed.
> Without attribution you cannot act on a bill.

Q: What is the best response to a 429?
+ Wait with exponential backoff and jitter, with a retry cap
- Retry at once in a tight loop :: This worsens the limit.
- Ignore the error :: The request is lost and the user gets nothing.
- Double the number of workers :: More callers hit the limit harder.
> Spacing retries gives the limit time to clear.

Q: Which change can reduce tokens without hurting answers?
+ Trim history and retrieve fewer, better passages, then re-run the golden set
- Remove the system prompt entirely :: It may break behaviour.
- Shorten all answers to one word :: Quality collapses.
- Turn off logging :: Logging does not drive token cost.
> Always measure quality after saving tokens.

Q: Why alert when spend is on course to pass the budget?
+ So you can act before the budget is gone
- It saves disk space :: Alerts do not change how much space backups use.
- It stops the model :: Alerts only notify.
- It reduces latency :: Alerts do not change speed.
> An early alert gives time to respond.
```

```cards
Where does cost come from? :: Input, retrieved context, history and output tokens
Backoff pattern? :: Exponential with jitter and a cap
Prompt caching? :: Reusing a large repeated prefix at lower cost
Why tag calls? :: To attribute spend to a feature or customer
```
