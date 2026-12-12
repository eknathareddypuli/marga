---
title: What to measure in an AI app
minutes: 12
summary: Add the signals a model call needs on top of normal service metrics: time to first token, token counts, cost, errors, and a quality signal.
---

A normal service is healthy when it is up, fast and returns few errors. An AI feature can meet all three and still be failing, because a wrong answer is a successful request. You need the usual signals plus a few that are specific to models.

## What you will learn

- Why uptime is not enough
- Latency for streaming models
- Tokens and cost as metrics
- Errors, rate limits and retries
- A quality signal

## Healthy does not mean correct

A model call that returns 200 with a fluent but wrong answer is invisible to uptime checks. Keep the golden signals of latency, traffic, errors and saturation, then add a way to see answer quality. Without it, the first alert is a customer complaint.

## Latency has two parts

For a streaming model, **time to first token** is what the user feels as responsiveness, and **tokens per second** is how fast the rest arrives. Total duration depends on output length, so a slow request may simply be a long answer. Record time to first token and total time as histograms, and label them with the model and the feature.

## Tokens are the unit of cost and load

Providers charge per input and output token, and context length drives latency and memory. Count input tokens, output tokens and cached tokens for every call. Labels such as feature, model and customer tier let you see which part of the product spends the money.

```promql
sum by (feature) (rate(llm_tokens_total{direction="output"}[5m]))
```

## Errors you will see

Expect timeouts, provider outages, **rate limit** responses (HTTP 429), content filter blocks and malformed output that fails your own parser. Count each separately. Retries without a limit multiply load and cost, so record retry counts and give up after a small number.

## A quality signal

Quality needs its own metric. Cheap options are the rate at which users regenerate or correct an answer, thumbs up and down, the share of answers that fail a schema check, and a sampled score from an evaluation. No single number is perfect, so watch several and compare them over time.

```diagram
title: What to measure in an AI app
node: u | User request | 0 | 0 | Starts a call. | Waits. | service
node: m | Model call | 1 | 0 | Tokens and latency. | Unmeasured. | service
node: c | Cost | 2 | 0 | Per feature. | Surprise bill. | store
node: q | Quality | 3 | 0 | Sampled. | Unknown. | security
edge: u | m
edge: m | c
edge: c | q
```

## Incident: Green dashboards, angry customers

> **Incident:** Support tickets said the summary feature gave odd answers while every dashboard showed healthy.

```console
$ curl -s metrics | grep llm_
llm_requests_total{status="200"} 48210
llm_requests_total{status="error"} 12
llm_regenerate_clicks_total 9140
(this is a simulated illustration, not a real incident)
(this is a simulated illustration, not a real incident)
```

Errors were tiny, but regenerate clicks were almost 19 percent of requests. A prompt change had made summaries drop key facts. Tracking the regenerate rate turned a silent quality failure into an alert.

## Common mistakes

- Watching only uptime and error rate.
- Recording average latency instead of time to first token and percentiles.
- Not counting tokens, so cost is a surprise.
- Retrying failed calls with no limit.
- Having no quality signal at all.

```quiz
Q: Why is uptime not enough for an AI feature?
+ A fast, successful response can still be wrong
- Models never go down :: Providers do have outages.
- Uptime cannot be measured :: It can, but it does not show answer quality.
- Errors do not matter :: They matter, but they miss wrong answers.
> A wrong answer is a successful request, so quality needs its own signal.

Q: Which latency number best matches how responsive a streaming answer feels?
+ Time to first token
- Total request duration only :: It depends on how long the answer is.
- CPU time of the web server :: It does not include model time.
- Database query time :: Unrelated to the model response.
> Users judge the wait before text starts appearing.

Q: Why count input and output tokens separately?
+ They are billed and constrained differently, and show where cost comes from
- Tokens are free :: Providers charge for tokens.
- Only output tokens exist :: Input tokens are counted and charged too.
- It makes the model faster :: Counting does not change speed.
> Labelled token counts show which feature spends the money.

Q: What is a cheap quality signal?
+ The rate at which users regenerate or correct answers
- The size of the log file :: This says nothing about answer quality.
- The number of servers :: Capacity does not measure correctness.
- The color of the dashboard :: Appearance is not a measurement.
> Behaviour of users often reveals quality problems first.
```

```cards
Time to first token? :: How long until the first text appears
Why count tokens? :: They drive cost, load and latency
What is HTTP 429? :: A rate limit response
Is a 200 response always good? :: No, the answer can still be wrong
```
