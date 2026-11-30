---
title: AI agents and MCP in production
summary: Limits, sandbox checks, MCP controls, evals and approval tiers for agents.
module: agent-platforms
---

## Questions to ask of any agent

| Question | Where to look |
|----------|---------------|
| What can it touch? | Sandbox mounts, network allow list, credentials |
| Who is it acting as? | Token subject, gateway audit log |
| When does it stop? | Step, time and cost limits, kill switch |
| How do we know it works? | Golden task pass rate and traces |

## Approval tiers

| Tier | Examples | Rule |
|------|----------|------|
| Read | Search, list, read logs | Runs freely, logged |
| Change | Open a pull request, scale within a limit | Logged and announced |
| Destructive | Delete data, change production, spend money | Person sees the exact call |

## MCP controls

| Control | Purpose |
|---------|---------|
| Approved registry | Only reviewed servers touch company data |
| Pinned versions | A quiet update cannot change behaviour |
| Gateway | One place for auth, policy, limits and logs |
| Description change alert | Catches poisoning and rug pulls |

## Handy commands

Run a command with no network, a read only root and no extra capabilities:

```bash
docker run --rm --network none --read-only --cap-drop ALL -v "$PWD":/work:ro alpine ls /work
```

Limit memory, processes and the user for an agent container:

```bash
docker run --rm --user 1000:1000 --memory 512m --pids-limit 100 alpine id
```

List what a service account may do:

```bash
kubectl auth can-i --list --as=system:serviceaccount:agents:triage -n prod
```

Check which network policies apply to the agent namespace:

```bash
kubectl get networkpolicy -n agents
```

Count tool calls by name in a trace file:

```bash
jq -r '.tool' trace.jsonl | sort | uniq -c | sort -rn
```

Pin a downloaded server archive by its hash:

```bash
sha256sum mcp-server.tgz
```

Stop a long run after a fixed time:

```bash
timeout 300 ./run-agent.sh
```

## Watch out for

> **Warning:** An agent with your personal login and open network can leak anything it can read.

> **Warning:** A deny list misses phrasings. Prefer a short allow list of actions.

> **Warning:** A changed tool description is text the model obeys. Pin versions and alert on changes.

> **Warning:** Retrying a write without an idempotency key repeats its effect.
