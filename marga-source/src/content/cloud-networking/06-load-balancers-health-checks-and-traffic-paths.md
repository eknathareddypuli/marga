---
title: Load balancers, health checks and traffic paths
minutes: 13
summary: Choose between layer 4 and layer 7, read health check failures, handle idle timeouts and source addresses, and drain targets without dropping requests.
---

Most cloud outages that look like the application is down are really a load balancer that cannot reach it, or that gave up too soon. Knowing the path of one request through the balancer turns those into short investigations.

## What you will learn

- Layer 4 and layer 7 and when to use each
- What a health check tells you
- Idle timeouts and long connections
- Client addresses behind a balancer
- Draining a target safely

## Layer 4 or layer 7

A layer 4 balancer forwards TCP or UDP connections without reading them. It is fast, can keep the client address, and suits databases and custom protocols. A layer 7 balancer understands HTTP, so it can route by host name or path, terminate TLS, rewrite headers and retry. It costs more and adds a hop that reads each request.

Choose layer 7 when you need routing or web features, and layer 4 when you need raw speed or a non HTTP protocol.

## Health checks decide who gets traffic

The balancer sends a check to each target, for example `GET /healthz` expecting a 200 within a few seconds. After enough failures it stops sending traffic. The usual failure causes are:

- The security group does not allow the balancer to reach the health check port.
- The check path needs a login or redirects, so it never returns 200.
- The app listens on a different port than the check.
- The check is too strict and flaps under load.

Keep the check cheap and local. A health endpoint that queries the database can take every target out of service at once when the database is slow.

## Timeouts and long connections

Balancers close idle connections after a set time, commonly 60 seconds. A request that takes longer, or a websocket that stays quiet, is cut and the client sees a reset or a 504. Make the application timeout shorter than the balancer idle timeout for normal requests, and use keepalives or raise the idle timeout for long lived connections.

## Source addresses and draining

A layer 7 balancer opens its own connection to your app, so the app sees the balancer address. The real client address arrives in a header such as `X-Forwarded-For`, which you should trust only from the balancer. A layer 4 balancer can preserve the source address, or use the PROXY protocol to pass it.

When a target is removed, set a **deregistration delay** so in flight requests finish. Without it, every deployment drops a few requests.

```diagram
title: Load balancers, health checks and traffic paths
node: c | Client | 0 | 0 | Opens a connection. | Idle timeout. | service
node: l | Load balancer | 1 | 0 | Routes and checks. | Wrong check. | security
node: t | Targets | 2 | 0 | Serve requests. | Marked unhealthy. | service
node: d | Drain delay | 2 | 1 | Finish in flight. | Dropped requests. | store
edge: c | l
edge: l | t
edge: t | d
```

## Incident: Every target unhealthy

> **Incident:** All targets went out of service during a database slowdown.

```console
$ aws elbv2 describe-target-health --target-group-arn $TG | grep -c unhealthy
6
(this is a simulated illustration, not a real incident)
(this is a simulated illustration, not a real incident)
```

The health endpoint ran a database query, so a slow database failed every check at once and the balancer had nowhere to send traffic. The check was changed to a cheap local one that reports whether the process can serve, and a separate readiness signal handled dependencies.

## Common mistakes

- Making the health endpoint call every dependency.
- Opening the application port to the world instead of only to the balancer.
- Forgetting that the app sees the balancer address, not the client.
- Leaving the deregistration delay at zero.
- Using a long request timeout above the balancer idle timeout.

```quiz
Q: When is a layer 7 balancer the better choice?
+ When you need routing by host or path, TLS termination or header handling
- When you need the lowest latency for a raw TCP protocol :: That favors layer 4, which does not read requests.
- When you have no HTTP traffic :: Without HTTP there is nothing for layer 7 to route on.
- When you want to avoid extra cost :: Layer 7 usually costs more.
> Layer 7 adds features at the cost of reading each request.

Q: Targets show unhealthy but the app works when you test it directly. What is the first thing to check?
+ Whether the security group lets the balancer reach the health check port
- The color of the console :: Unrelated to health.
- The age of the container image :: Image age does not decide reachability.
- The number of replicas :: Replica count does not change whether checks arrive.
> Reachability from the balancer is the most common cause.

Q: Why avoid a database query in the health check?
+ A slow database can mark every target unhealthy at once
- Queries are not allowed in HTTP :: They are allowed. They are just a risky dependency.
- It makes the response too small :: Response size is not the issue.
- It breaks TLS :: TLS is unaffected.
> Checks should reflect whether the process can serve, not every dependency.

Q: What does a deregistration delay do?
+ Lets in flight requests finish before a target is removed
- Speeds up deployments :: It makes removal slightly slower, by design.
- Encrypts connections :: It does not affect encryption.
- Blocks new targets :: New targets are unaffected.
> Draining prevents dropped requests during deployments.
```

```cards
Layer 4 versus layer 7? :: 4 forwards connections, 7 understands HTTP and can route and rewrite
Where is the client address on layer 7? :: In X-Forwarded-For, trusted only from the balancer
Why set a drain delay? :: So in flight requests finish
Common idle timeout value? :: About 60 seconds
```
