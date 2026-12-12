## What do you monitor for an AI feature beyond the usual service metrics?
level: junior
Time to first token, total duration, input and output tokens, error and rate limit counts, and a quality signal such as regenerate rate or a sampled evaluation score. Uptime alone cannot see a wrong answer.

## How do you trace a retrieval augmented request?
level: mid
One trace per request with spans for embedding, search, rerank and the model call, linked by a trace id. I record model name, token counts, retrieved document ids and prompt version, not full text, so I can see which step was slow or wrong.

## How do you know a prompt change did not make things worse?
level: mid
I keep a versioned golden set of real cases, run it in the pipeline on every change and compare scores with the last good run. I also sample live traffic and add new failures to the set.

## How would you control the cost of an AI feature?
level: senior
Tag every call with feature, model and customer, set budgets with early alerts, trim history and retrieval, cache large repeated prefixes, route easy requests to a smaller model and cap retries and agent loops. I re-run evaluation after each saving.

## A customer says they saw another person data in an answer. What do you do?
level: senior
Switch the feature to a safe response, preserve traces and versions, roll back the last change, and check how results are scoped to the customer. Then I add a test, redact stored text and review access to raw logs.
