---
title: Unit economics: cost per token and per request
minutes: 12
summary: Turn AI spend into a unit cost such as cost per thousand tokens or per request, compare models and hosting options, and set budgets that survive growth.
---

A total bill hides what changed. A unit cost, such as cost per request, ties spend to what the product does, so you can see which change moved it and decide whether it is worth it.

## What you will learn

- Choosing a unit: token, request, user or task
- Input and output tokens and caching
- Self hosted and API costs side by side
- Dashboards and alerts on unit cost
- Budgets, limits and growth

## Pick a unit

Cost per **thousand tokens** compares models. Cost per **request** or per **completed task** compares features. Cost per **active user** helps pricing. Use more than one, and write down what each includes.

## Tokens in and out

Most hosted models charge different prices for input and output tokens, and many offer lower prices for cached prompt prefixes. Long prompts, large retrieved context and chat history grow input tokens quietly. Long answers grow output tokens, which usually cost more.

## Compare hosting options

For a hosted API, cost is tokens times price. For self hosting, cost is GPU hours divided by tokens served, plus engineering time and idle capacity. Self hosting wins at high steady volume and loses when traffic is low or spiky. Compare at your real volume, with idle time included.

## Dashboards and alerts

Record input and output tokens, model and feature on every request, for example with OpenTelemetry GenAI attributes. Show cost per request by feature, and alert when it rises by a set percentage, because that catches a prompt change on the day it ships.

## Budgets

Set a budget and a hard limit per team or key, and show remaining budget in the dashboard. Plan for growth: cost per request times expected requests, with a margin.

```diagram
title: From a request to a unit cost
node: req | Request | 0 | 1 | Tokens in and out. | Hidden growth. | service
node: rec | Usage record | 1 | 1 | Model and feature tags. | Missing tags. | store
node: calc | Cost per request | 2 | 1 | Tokens times price. | Wrong price table. | process
node: dash | Dashboard and alert | 3 | 1 | Shows the change. | No one watching. | service
edge: req | rec
edge: rec | calc
edge: calc | dash
```

## Incident: Spend tripled after a feature change

> **Incident:** Retrieved documents doubled the prompt and the monthly bill followed.

```console
$ psql -c "select feature, round(avg(cost_usd),4) from usage group by 1"
feature | round
summary | 0.0210
search | 0.0480
(this is a simulated illustration, not a real incident)
```

A team added retrieved documents to every prompt to improve answers. Prompts grew from two thousand to six thousand tokens. The monthly report showed only the total, so it took three weeks to link the bill to the change. They added input and output token counts per feature, a cost per request chart and an alert on a ten percent change, and tuned retrieval to send fewer chunks.

## Common mistakes

- Watching only the total bill
- Ignoring the price difference between input and output tokens
- Comparing self hosting and APIs without idle time
- Having no limit per team or key

```quiz
Q: Why use a unit cost?
+ It ties spend to what the product does
- It lowers the bill :: No.
- It removes tokens :: No.
- It replaces budgets :: No.
> You can see which change moved the cost.

Q: Why do long prompts matter?
+ Input tokens grow and are billed
- They are free :: No.
- They speed up answers :: No.
- They remove output cost :: No.
> Input tokens add cost on every request.

Q: When does self hosting tend to win?
+ At high steady volume
- At very low traffic :: No.
- When GPUs are idle :: No.
- Never :: No.
> Steady load keeps GPUs busy.

Q: What should you alert on?
+ A change in cost per request
- Only the total :: No.
- Pod names :: No.
- Image sizes :: No.
> It catches a prompt change when it ships.
```

```cards
Cost per request :: Spend divided by requests served
Input token :: Token sent in the prompt
Output token :: Token generated in the reply
Prompt caching :: Lower price for a reused prompt prefix
```
