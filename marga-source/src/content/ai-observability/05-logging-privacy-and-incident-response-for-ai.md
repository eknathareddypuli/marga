---
title: Logging, privacy and incident response for AI
minutes: 13
summary: Log enough to investigate without keeping personal data, spot prompt injection and data leaks, and roll back a bad prompt or model quickly.
---

AI logs are risky because prompts and answers contain what people typed. You need logs that explain an incident while keeping private data out, and a quick way to undo a bad change.

## What you will learn

- What to log and for how long
- Redaction and access control
- Signals of attack and misuse
- Versioning prompts and models
- An incident runbook for AI features

## Log for a purpose

Decide what questions you must answer later: which prompt version ran, which model, how many tokens, which documents were retrieved, what the guard checks returned. Log those by default. Store full text only for a sample or for a short time with a clear reason, and set a retention period.

## Redact and restrict

Remove or mask emails, phone numbers, access tokens and identifiers before storing text. Limit who can read raw prompts, keep access logged, and keep them out of general purpose log search. A log of customer conversations is sensitive data and needs the same care as the database it came from.

## Look for misuse

Watch for signs of **prompt injection** such as instructions to ignore rules inside retrieved documents, unusual tool calls, answers that contain secrets or system prompt text, and sudden spikes from one account. Count guardrail blocks and review a sample. The OWASP list for model applications is a good checklist.

## Version everything that shapes answers

Give prompts, model versions, retrieval settings and tool definitions version numbers, and put the version on every trace. Then a bad answer can be tied to a change, and a rollback is a config change instead of a rewrite. Keep the previous good version ready to switch to.

## A runbook for AI incidents

Write steps for the common cases: a wrong or harmful answer, a data leak, a cost spike and a provider outage. For each, state who decides, how to switch off the feature or fall back to a safe response, how to roll back the prompt or model, and how to preserve evidence. Practise it, as you would any incident.

```diagram
title: Logging, privacy and incident response for AI
node: l | Minimal logs | 0 | 0 | Ids and sizes. | Raw text. | store
node: r | Redaction | 1 | 0 | Masked. | Leaks. | security
node: v | Versions | 2 | 0 | On every trace. | Unknown. | service
node: b | Rollback | 3 | 0 | One switch. | Rewrite. | service
edge: l | r
edge: r | v
edge: v | b
```

## Incident: The answer that quoted a stranger

> **Incident:** A user saw part of another customer message inside an answer.

```console
$ trace-query --id 71ac
prompt_version=p-41 retrieved_docs=3 doc_source=chat_history_index
(this is a simulated illustration, not a real incident)
(this is a simulated illustration, not a real incident)
```

A new index had mixed chat histories from different customers into one search. The team switched the feature to a safe response, rolled back the index change, redacted stored text and added a test that checks results are scoped to the customer.

## Common mistakes

- Storing every prompt and answer forever.
- Letting anyone search raw conversation logs.
- Having no version on the prompt or model in traces.
- No switch to turn the feature off safely.
- Never practising an AI incident.

```quiz
Q: What should AI logs hold by default?
+ Versions, token counts, retrieved ids and check results rather than full text
- Every full conversation forever :: This keeps private data without a reason.
- Passwords for debugging :: Secrets must never be logged.
- Nothing at all :: Then incidents cannot be explained.
> Metadata explains most incidents and carries less risk.

Q: What is prompt injection?
+ Hidden or malicious instructions in input or documents that try to change the model behaviour
- A database index :: An index speeds queries and has no link to attacks on prompts.
- A faster model :: Unrelated to speed.
- A cost report :: Unrelated to attacks.
> It is a top risk for applications that read untrusted text.

Q: Why version prompts and put the version on traces?
+ So a bad answer can be tied to a change and rolled back quickly
- To make prompts longer :: Version numbers do not change length.
- To avoid testing :: Tests are still needed.
- To hide changes :: Versions make changes visible.
> Traceable changes allow fast rollback.

Q: What should the first step of a data leak runbook be?
+ Switch to a safe response or turn the feature off, then preserve evidence
- Wait for more reports :: Harm continues.
- Delete all logs :: This destroys evidence.
- Blame the model provider :: It does not stop the leak.
> Stop the harm first, then investigate.
```

```cards
Redact before storing? :: Yes, mask personal data and secrets
Rollback needs what? :: Versioned prompts, models and settings
Injection signal? :: Retrieved text that tells the model to ignore its rules
Who reads raw prompts? :: Only a few, with access logged
```
