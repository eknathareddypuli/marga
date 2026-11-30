---
title: Agentic SRE: triage, runbooks and reviewed changes
minutes: 15
summary: Use agents in operations safely: read only triage first, runbooks as skills, changes made as reviewed pull requests, and measures of whether the agent really helps.
---

Agents can help an on call engineer by gathering evidence, matching an alert to a runbook and drafting a fix. The way to do this safely is to start with read only work, let the agent propose changes as ordinary reviewed pull requests, and measure whether it saves time or only adds noise. This lesson ties the earlier controls into one operating model.

## What you will learn

- Read only triage: gather evidence and summarise
- Runbooks and skills the agent can follow
- Changes as pull requests with review and tests
- Human in the loop during incidents
- Measuring value: time saved, accuracy and cost

## Start with read only

The first job is triage. When an alert fires, the agent reads dashboards, logs, recent deploys and the runbook, then posts a short summary with links to the evidence. It cannot change anything. This is useful immediately, risks little and teaches you how often its summaries are right, which tells you how far to trust it.

## Runbooks as skills

A runbook written for people can be adapted for an agent: clear trigger, checks to run, expected outputs and safe actions. Package it with its scripts so the agent runs tested commands rather than inventing them. Keep the runbook and the scripts in version control, so a change to either is reviewed and the agent always uses the current one.

## Changes through pull requests

When a fix is needed, the agent opens a pull request with the change, the reasoning and the evidence, and the usual pipeline runs tests and policy checks. A person reviews and merges. For urgent mitigations that have a pre approved runbook, such as restarting one service or scaling up within a limit, the agent may act, with an announcement in the incident channel and an automatic rollback plan.

## People in the loop

During an incident the agent supports, not leads. It posts findings, keeps a timeline, drafts updates for people to send and suggests next checks. The incident commander decides. Be clear about which messages come from the agent, and never let it make a customer facing statement without a person approving it.

## Measure the value

Track time to first useful finding, how often the summary was correct, how often a person had to redo the work, the number of actions taken and the cost per incident. Review wrong cases in the post incident review like any other contributing factor. If the numbers do not improve, narrow the agent or turn it off.

```diagram
title: Agentic SRE: triage, runbooks and reviewed changes
node: alert | Alert | 0 | 1 | Starts triage. | Noisy alert. | observe
node: tri | Read only triage | 1 | 1 | Evidence and summary. | Wrong summary. | process
node: skill | Runbook skill | 2 | 1 | Tested steps. | Stale runbook. | store
node: pr | Pull request | 3 | 1 | Reviewed change. | Skipped review. | security
node: human | On call engineer | 2 | 2 | Decides and approves. | Overtrusts agent. | client
edge: alert | tri
edge: tri | skill
edge: skill | pr
edge: pr | human
```

## Incident: The summary that sounded certain and was wrong

> **Incident:** A triage agent summarised a latency alert as caused by the last deploy, and the engineer rolled back without checking, while the real cause was an expired certificate on a dependency.

```console
$ triage-agent summary --alert latency-api-p99
Likely cause: deploy 4412 (confidence high)
$ openssl s_client -connect billing.internal:443 -servername billing.internal </dev/null 2>/dev/null | openssl x509 -noout -enddate
notAfter=Nov 27 02:00:00 2026 GMT
(this is a simulated illustration, not a real incident)
```

The summary linked only the deploy, and nobody asked what evidence was missing. The rollback changed nothing and cost twenty minutes. In the review the team required each summary to list the evidence checked and what was not checked, added a certificate expiry check to the triage skill, and trained people to treat a summary as a lead, not a conclusion.

## Common mistakes

- Giving an agent write access before it has proved itself read only
- Letting the agent change production without a reviewed pull request or a pre approved runbook
- Treating a confident summary as proof
- Letting an agent send customer messages unreviewed
- Not measuring whether the agent helps

```quiz
Q: What is a good first job for an operations agent?
+ Read only triage with evidence links
- Deleting old resources :: Too risky.
- Changing production configuration :: Too risky first.
- Sending customer updates :: Needs people.
> It is useful, low risk and shows how reliable the agent is.

Q: How should the agent usually propose a fix?
+ As a reviewed pull request with evidence
- By editing production directly :: Skips review.
- By emailing a command :: No tests or record.
- By waiting silently :: Not helpful.
> The normal pipeline gives tests, policy checks and a record.

Q: What should a triage summary contain besides the likely cause?
+ The evidence checked and what was not checked
- Only a confidence word :: Not verifiable.
- A joke :: Not helpful.
- The model name only :: Not enough.
> Listing gaps helps the engineer see what to verify before acting.

Q: How do you decide whether the agent is worth keeping?
+ Track time to first finding, accuracy, rework and cost
- Ask if people like it :: Not enough.
- Count its messages :: Volume is not value.
- Compare model sizes :: Not the measure.
> If the numbers do not improve, narrow it or turn it off.
```

```cards
Read only triage :: Gathering evidence and summarising without changing anything
Runbook skill :: A runbook packaged with tested scripts for an agent
Pre approved action :: A small mitigation allowed by a reviewed runbook with a limit
Rework rate :: How often a person had to redo the agent's work
```
