---
title: Observability for AI apps
summary: Signals to record on every model call, PromQL examples, trace attributes, evaluation habits and an incident checklist.
module: ai-observability
---

## Signals per model call
| Signal | Why |
|---|---|
| Time to first token | What the user feels |
| Total duration | Includes answer length |
| Input, output, cached tokens | Cost and load |
| Error type and 429 count | Provider and limit health |
| Finish reason | Cut off, filtered or complete |
| Prompt and model version | Ties answers to changes |

## Metrics in PromQL
```promql
sum by (feature) (rate(llm_tokens_total{direction="output"}[5m]))
histogram_quantile(0.95, sum by (le, model) (rate(llm_time_to_first_token_seconds_bucket[5m])))
sum(rate(llm_requests_total{status="429"}[5m])) / sum(rate(llm_requests_total[5m]))
```

## Trace attributes
```text
gen_ai.operation.name = chat
gen_ai.request.model = model-name
gen_ai.usage.input_tokens = 1840
gen_ai.usage.output_tokens = 212
app.prompt_version = p-41
app.feature = support-summary
```

## Look at a trace store from the shell
```bash
curl -s "http://localhost:3200/api/search?tags=app.feature%3Dsupport-summary&limit=5"
curl -s "http://localhost:9090/api/v1/query?query=sum(rate(llm_requests_total%5B5m%5D))"
```

## Run an evaluation in the pipeline
```bash
python -m evals.run --set golden-v12 --out results.json
python -m evals.compare --base last-good.json --new results.json --max-drop 0.03
```

## Retry with backoff
```bash
for i in 1 2 3 4; do
  curl -sf "$URL" && break
  sleep $((2 ** i))
done
```

## Incident checklist
```text
1. Switch to the safe response or turn the feature off
2. Preserve traces and the prompt, model and index versions
3. Roll back the last prompt, model or retrieval change
4. Check the golden set on the rolled back version
5. Write down the cause and add a test
```

> **Warning:** Do not log secrets, API keys or full customer conversations by default. Redact first and set a retention period.

> **Warning:** A model judge can favour long answers or its own style. Calibrate it against human scores before trusting it.

> **Warning:** Retrying 429 responses immediately makes the limit worse. Back off with jitter and cap the retries.

> **Warning:** Provider model aliases can change behaviour without a deploy. Pin a dated version and test before moving.
