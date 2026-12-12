---
title: Tracing LLM calls, retrieval and agents
minutes: 13
summary: Trace one request across retrieval, model calls and tool use so you can see where time, tokens and mistakes come from.
---

An AI request is rarely one call. It may search documents, build a prompt, call a model, call a tool, then call the model again. A trace joins those steps so a slow or wrong answer can be explained.

## What you will learn

- What a trace looks like for retrieval and agents
- Spans for model calls
- Attributes worth recording
- Agent loops and runaway cost
- Standard names and their limits

## One request, many steps

A retrieval augmented request might run an embedding call, a vector search, a rerank step and a model call. An agent adds a loop: the model chooses a tool, the tool runs, the result goes back to the model. Each step becomes a span, so the trace shows the order and the time of every step.

## A span per model call

Record the operation, the model name, the number of input and output tokens, the finish reason and the error if any. Link it to the parent span of the user request. Use the same trace across services so a slow retrieval service shows up inside the same picture.

```json
{
  "name": "chat claude-model",
  "attributes": {
    "gen_ai.operation.name": "chat",
    "gen_ai.request.model": "model-name",
    "gen_ai.usage.input_tokens": 1840,
    "gen_ai.usage.output_tokens": 212
  }
}
```

## What to attach, and what not to

Useful attributes are the prompt template version, the model, the retrieved document ids, the number of documents, the tool name and the outcome. Full prompts and answers may contain personal data, so store them only when you have a reason, sampled and redacted. Ids and sizes usually answer the question without copying content.

## Watch the loop

An agent can call tools repeatedly. Put a step count and a token budget on every run, record both on the trace, and alert when a run passes its budget. A trace with forty tool spans is a clear sign of a loop that is spending money without making progress.

## Conventions help, but check the version

OpenTelemetry publishes semantic conventions for generative AI so tools agree on names. They have been changing, so pin the version you use and read the current specification. Even with a standard, keep a few attributes of your own, such as the feature name.

```diagram
title: Tracing LLM calls, retrieval and agents
node: r | Retrieve | 0 | 0 | Finds documents. | Slow search. | store
node: p | Prompt | 1 | 0 | Built from template. | Wrong version. | service
node: m | Model | 2 | 0 | Tokens spent. | Long output. | service
node: t | Tool | 3 | 0 | Acts. | Loops. | security
edge: r | p
edge: p | m
edge: m | t
```

## Incident: The agent that looped all night

> **Incident:** A support agent used far more tokens than usual and no one knew why.

```console
$ trace-query --service support-agent --min-spans 30
trace 9f2c: 41 spans, 38 tool calls to search_orders, 612k tokens
(this is a simulated illustration, not a real incident)
(this is a simulated illustration, not a real incident)
```

One request kept calling the same search tool because the answer never matched its stop condition. A step limit and a token budget per run ended the loop, and an alert on span count caught the next one in minutes.

## Common mistakes

- Logging only the final answer and not the steps.
- Not linking retrieval and model spans in one trace.
- Storing full prompts with personal data by default.
- Letting agents run with no step or token limit.
- Mixing convention versions between services.

```quiz
Q: Why trace a retrieval augmented request?
+ To see time and failures at each step, from search to model call
- To make the model smarter :: Tracing observes, it does not change the model.
- To remove the need for logs :: Traces and logs complement each other.
- To reduce token cost directly :: Tracing helps find costs but does not lower them alone.
> A trace shows which step was slow or wrong.

Q: Which attributes are usually safe and useful to record on a model call span?
+ Model name, token counts, finish reason and prompt template version
- Full customer messages by default :: They may hold personal data.
- The API key :: Secrets must never be in telemetry.
- The entire database :: Far too much and a risk.
> Metadata answers most questions without copying content.

Q: How do you catch an agent stuck in a loop?
+ Set a step and token budget per run and alert on span count
- Hope it stops :: Loops can run for a long time.
- Increase the timeout to an hour :: It lets the loop cost more.
- Turn off tracing :: That removes the evidence.
> Budgets stop the loop and alerts show it happened.

Q: Why pin the semantic convention version?
+ The standard is still changing, so names may differ between versions
- It makes spans faster :: Version pinning does not affect speed.
- It encrypts the traces :: It has nothing to do with encryption.
- Conventions never change :: They have been evolving.
> Consistent names keep queries and dashboards working.
```

```cards
What is a span? :: One timed step in a trace
What links the steps? :: A shared trace id
Agent loop guard? :: A step limit and a token budget
Safe to store full prompts by default? :: No, they can hold personal data
```
