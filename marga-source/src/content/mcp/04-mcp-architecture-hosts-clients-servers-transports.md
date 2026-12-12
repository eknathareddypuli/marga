---
title: MCP architecture: hosts, clients, servers and transports
minutes: 13
summary: Understand the connection lifecycle, JSON-RPC messages, the stdio and HTTP transports, and the capabilities each side offers.
---

MCP is a small protocol with clear parts. Knowing the lifecycle and message flow lets you read logs, write servers and debug connection problems without treating the SDK as a black box.

## What you will learn

- How a connection starts, in the older and the 2026-07-28 revisions
- JSON-RPC messages for listing and calling tools
- Transports: stdio and streamable HTTP
- Capabilities on the client side

## Lifecycle

The protocol changed shape in 2026, so you will meet two lifecycles. Servers and clients in the wild support both for a while.

**Up to revision 2025-11-25 (stateful).**

1. The client opens a connection and sends `initialize` with the protocol version it supports and its capabilities.
2. The server replies with its chosen version, capabilities and information about itself.
3. The client sends an `initialized` notification, and normal operation begins.
4. Either side can send requests and notifications until the connection closes. Over HTTP the server could hand out a session id in an `Mcp-Session-Id` header.

**Revision 2026-07-28 (stateless).** The `initialize` handshake and protocol-level sessions are removed. Every request carries its own protocol version and client capabilities, and a server describes itself when asked, so any request can reach any server instance. That is what lets a remote server sit behind a plain load balancer. Check the current specification for the exact request shape, because this revision has breaking changes.

Capabilities still say what each side supports, such as tools, resources and prompts. If versions or capabilities do not match, the connection must fall back or fail clearly.

## Messages

All messages are JSON-RPC 2.0: requests have an `id` and a `method`, responses return `result` or `error`, notifications have no `id`.

```text
{"jsonrpc": "2.0", "id": 2, "method": "tools/list"}
{"jsonrpc": "2.0", "id": 3, "method": "tools/call",
 "params": {"name": "get_ticket", "arguments": {"ticket_id": "TCK-1042"}}}
```

A tool call result contains content blocks (text, images or resources) and a flag showing whether it was an error. The client passes tool definitions to the model, and when the model requests a call, the host decides whether to run it (often after asking the user).

## Transports

- **stdio**: the host starts the server as a child process and exchanges messages over standard input and output. Simple, local, and no network. The server must write only protocol messages to standard output; logs go to standard error.
- **Streamable HTTP**: the server runs as a web service, the client sends requests over HTTP, and the server can stream responses. Used for remote and shared servers, with authentication such as OAuth. In the 2026-07-28 revision it carries no session id, and requests include headers such as `Mcp-Method` so gateways can route them without parsing the body.

The older HTTP-plus-SSE transport (from the 2024 specification) is deprecated, with at least a year before removal, so move any server that still uses it to Streamable HTTP. The choice affects security: a local stdio server runs with your user's permissions, a remote server needs network authentication and TLS.

## Client-side features

Besides consuming tools, clients may offer features that servers can ask for: **roots** (which directories the server may work in), **sampling** (the server asks the host's model to generate text, with user approval) and **elicitation** (asking the user for input). Roots, sampling and logging are deprecated in the 2026-07-28 revision: they still work and will for at least twelve months, but new servers should not depend on them. Hosts should keep a human in control of sensitive steps. Because features vary between hosts, a server should work without them, or explain clearly when it needs one.

```predict
Q: A stdio MCP server prints debug messages with print() and the client reports "invalid JSON". What happened and how do you fix it?
???
The debug text went to standard output, which is reserved for protocol messages. Log to standard error or a file instead.
> stdout is the protocol channel.
```

## How the parts fit together

The lesson in one picture: each box is a section of this lesson, in the order you meet it. Select a box to see what it does and the mistake that usually goes with it.

```diagram
title: How MCP architecture: hosts, clients, servers and... fits together
node: n1 | Lifecycle | 0 | 0 | The protocol changed shape in 2026, so you will meet two lifecycles: a stateful initialize handshake and the stateless 2026-07-28 revision. | Ignoring protocol version negotiation. | process
node: n2 | Messages | 1 | 1 | All messages are JSON-RPC 2.0: requests have an id and a method, responses return result or error, notifications have no id. | Assuming every client supports every feature. | queue
node: n3 | Transports | 2 | 0 | stdio: the host starts the server as a child process and exchanges messages over standard input and output. | Printing logs to standard output in stdio servers. | process
node: n4 | Client-side features | 3 | 1 | Besides consuming tools, clients may offer features that servers can ask for: roots (which directories the server may work in), sampling (the server asks the host's... | Running a remote server without authentication. | client
edge: n1 | n2
edge: n2 | n3
edge: n3 | n4
```

## Incident: The connection that closed at once

> **Incident:** A new server worked in the inspector but the host reported a parse error.

```console
$ python server.py < /dev/null | head -2
Starting ticket server v0.3...
{"jsonrpc":"2.0","id":1,"result":{"protocolVersion":"2025-11-25"}}
```

The startup banner was printed to standard output before any protocol message, so the client could not parse the stream. The banner was moved to standard error, a test was added that checks that standard output contains only valid JSON lines, and the README explains how to enable debug logs safely.

## Common mistakes

- Printing logs to standard output in stdio servers
- Ignoring protocol version negotiation
- Assuming every client supports every feature
- Running a remote server without authentication

```quiz
Q: What message format does MCP use?
+ JSON-RPC 2.0
- XML-RPC :: No.
- SMTP :: No.
- FTP :: No.
> Requests, responses, notifications. Re-read the matching lesson section for the full reasoning.

Q: In revisions up to 2025-11-25, what is the first step of a connection?
+ initialize with version and capabilities
- tools/call :: After initialisation.
- shutdown :: Last.
- ping only :: Not required.
> Capability negotiation. The 2026-07-28 revision removes this handshake and sends version and capabilities with every request. Re-read the matching lesson section for the full reasoning.

Q: Which transport suits a local helper started by the host?
+ stdio
- Streamable HTTP always :: Heavier.
- FTP :: No.
- Email :: No.
> Child process over stdin and stdout. Re-read the matching lesson section for the full reasoning.

Q: Where should a stdio server write logs?
+ Standard error or a file
- Standard output :: Breaks the protocol.
- The tool result :: Wrong channel.
- Nowhere :: Hard to debug.
> Keep stdout clean. Re-read the matching lesson section for the full reasoning.
```

```cards
Lifecycle :: initialize then operate (to 2025-11-25); stateless requests (2026-07-28)
Messages :: JSON-RPC requests, responses, notifications
tools/list and tools/call :: discover and run
stdio :: local child process
Streamable HTTP :: remote, needs auth
Logs :: stderr for stdio servers
```
