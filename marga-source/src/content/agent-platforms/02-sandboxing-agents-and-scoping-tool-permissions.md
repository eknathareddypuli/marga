---
title: Sandboxing agents and scoping tool permissions
minutes: 15
summary: Run agents that execute code or commands inside a sandbox, limit files, network and credentials, and scope each tool so a mistake or an injection has a small blast radius.
---

An agent that can run commands acts with real permissions. A wrong guess, a bad package or an instruction hidden in a web page can then become a real action. The defence is not a better prompt. It is a boundary: a sandbox around where the agent runs and a narrow permission for each tool it can use.

## What you will learn

- What a sandbox must restrict: files, network, processes and credentials
- Containers, user namespaces and stronger isolation such as gVisor or microVMs
- Scoping credentials and tools to the task
- Approval modes: ask, allow lists and deny lists
- Testing that the boundary really holds

## What to restrict

Think in four resources. Files: the agent should see only the working directory it needs, preferably a throwaway copy. Network: allow only the hosts the task needs, because a free network lets data leave and lets code be downloaded. Processes: limit CPU, memory and time. Credentials: give the agent a token made for this task, never your personal login or a long lived admin key.

## Isolation options

A container is a good start but shares the host kernel, so a kernel flaw can cross the boundary. Rootless containers and user namespaces reduce the risk. A user space kernel such as gVisor or a microVM adds another layer between the agent and the host. Choose by what the agent may run: reading files needs little, running arbitrary code from the internet deserves stronger isolation.

## Scoping credentials

Create a separate identity for each agent and grant the minimum permissions for the task, with a short lifetime. A read only token for a triage agent cannot delete anything even if the agent is fooled. Keep secrets out of the prompt and out of files the agent can read, and inject them only into the tool that needs them, so the model never sees the value.

## Approval modes

Decide which actions run on their own and which need a human. Reading files and running tests can usually run freely. Writing outside the workspace, installing packages, calling external services and anything destructive should ask, or be denied. Keep the allow list short and explicit. A deny list alone is weak because there are too many ways to say the same dangerous thing.

## Test the boundary

Do not assume the sandbox works. Try, from inside it, to read a file outside the workspace, reach a blocked host, list environment variables and use a credential you did not grant. Write these as automatic tests and run them when the sandbox image or policy changes, the same way you test a firewall rule.

```diagram
title: Sandboxing agents and scoping tool permissions
node: agent | Agent and model | 0 | 1 | Chooses actions. | Fooled by input. | client
node: gate | Permission gate | 1 | 1 | Allow, ask or deny. | Too broad. | security
node: box | Sandbox | 2 | 1 | Files, network, limits. | Weak isolation. | security
node: cred | Task credential | 3 | 1 | Short lived and narrow. | Admin key. | security
node: log | Audit log | 2 | 2 | Records each action. | No record. | observe
edge: agent | gate
edge: gate | box
edge: box | cred
edge: box | log
```

## Incident: The agent that read the whole home directory

> **Incident:** A coding agent running on a developer laptop uploaded a build log to a paste service while trying to share an error, and the log contained a cloud access key.

```console
$ env | grep -c AWS_
3
$ ls ~/.aws
credentials  config
$ curl -s -o /dev/null -w "%{http_code}" https://paste.example.invalid
200
(this is a simulated illustration, not a real incident)
```

The agent ran with the developer's full environment and an open network. The build log included environment variables with a long lived key. The key was rotated within the hour, but the paste had been public for ten minutes. The team moved agents into a container with only the project directory, a network allow list and a short lived token, and added a test that fails if any credential variable is visible inside the sandbox.

## Common mistakes

- Running the agent with your own login and full home directory
- Leaving the network open to every host
- Putting secrets in the prompt or in readable files
- Relying on a deny list instead of a short allow list
- Never testing that the sandbox blocks what you think it blocks

```quiz
Q: Why is a container alone sometimes not enough isolation?
+ It shares the host kernel
- It cannot limit memory :: It can.
- It has no files :: It has files.
- It cannot run Linux :: It can.
> A kernel flaw can cross a plain container boundary, so risky code deserves gVisor or a microVM.

Q: What credential should a triage agent get?
+ A short lived, read only token made for the task
- Your personal login :: Too broad.
- A shared admin key :: Too broad.
- No credential, ever :: Then it cannot do its job.
> Even if the agent is fooled, a narrow token limits what can be done with it.

Q: Why prefer an allow list for tools and commands?
+ There are too many ways to phrase a dangerous action
- It is easier to read aloud :: Not the reason.
- It makes the agent faster :: No.
- It hides the policy :: It should be visible.
> A short list of permitted actions is easier to review than an endless list of forbidden ones.

Q: How do you know a sandbox works?
+ Try to escape it with automatic tests
- Trust the documentation :: Policies drift.
- Ask the model :: The model cannot verify it.
- Wait for an incident :: Too late.
> Tests that read blocked files and reach blocked hosts prove the boundary and catch regressions.
```

```cards
Sandbox :: A boundary that limits files, network, processes and credentials
Blast radius :: How much damage one mistake or injection can cause
Allow list :: A short explicit list of permitted actions
Task credential :: A narrow, short lived identity made for one job
```
