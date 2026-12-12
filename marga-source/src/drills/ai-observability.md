## Green dashboards, odd answers
level: mid
Errors are low but regenerate clicks are high after a prompt change.

```text
$ curl -s metrics | grep llm_
llm_requests_total{status="200"} 48210
llm_requests_total{status="error"} 12
llm_regenerate_clicks_total 9140
```
? What does this suggest?
+ Answer quality fell even though requests succeeded
- The servers are overloaded
- The database is down
why: A high regenerate rate is a quality signal that error counts cannot show.

## The agent that looped all night
level: mid
A single request has 41 spans and 38 calls to the same tool.

```text
$ trace-query --service support-agent --min-spans 30
trace 9f2c: 41 spans, 38 tool calls to search_orders, 612k tokens
```
? What is the likely cause and fix?
+ The agent loops, so add a step limit and token budget and alert on span count
- The network is slow, so add servers
- The tool is too fast, so remove it
why: Many repeated tool spans in one trace show a loop with no progress.

## The model upgrade that hurt
level: senior
The refund questions dropped from 0.91 to 0.63 after a provider moved an alias.

```text
$ eval run --set golden-v12
refund_policy: 0.91 -> 0.63
format_valid: 0.99 -> 0.97
```
? What should the team do?
+ Pin a dated model version, adjust the prompt and move on a chosen day
- Ignore the golden set
- Switch off evaluation
why: Pinned versions plus a golden set let you control when behaviour changes.

## The retry storm
level: senior
Workers retried every failure at once and spend tripled.

```text
$ grep -c "429" worker.log
9822
$ grep -c "retry attempt" worker.log
58110
```
? What fixes it?
+ Exponential backoff with jitter, a retry cap and a queue for non urgent work
- Retry faster
- Add more workers
why: Spacing and capping retries stops a limit from turning into a storm.

## The answer that quoted a stranger
level: senior
A new index mixed chat histories from different customers.

```text
$ trace-query --id 71ac
prompt_version=p-41 retrieved_docs=3 doc_source=chat_history_index
```
? What is the first action?
+ Switch to a safe response, roll back the index change and preserve evidence
- Wait for more reports
- Delete all logs
why: Stop the harm first, then investigate with preserved traces and versions.
