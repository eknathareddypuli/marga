## What does eBPF give Cilium compared with iptables based networking?
level: junior
eBPF lets Cilium run verified programs in the kernel at the point a packet is handled. Decisions use hash maps instead of long rule chains, so lookups stay fast as services grow, and the same hooks produce flow data for observability without extra agents.

## How does Cilium decide whether traffic is allowed?
level: junior
It gives each set of pods with the same labels a numeric identity and checks policy against identities, ports and, if configured, DNS names or HTTP rules. Because the rule is about identity, it keeps working when pod IP addresses change.

## How do you roll out default deny safely?
level: mid
I watch real flows in Hubble or use audit mode, write allow rules from what is observed, include DNS and health checks explicitly, then enforce one namespace at a time with a rollback ready. I check dropped flows after each step.

## When would you choose a per node mesh over sidecars?
level: mid
When memory and rollout cost of a proxy in every pod is a problem and I need mainly encryption and layer 3 and 4 policy. I keep layer 7 proxies only for services that need them, and I accept that pods on a node share the proxy.

## How do you introduce Tetragon enforcement without breaking workloads?
level: senior
I run policies in observe mode first, read a representative period of events, add exceptions for legitimate tools, then enforce a small set of high confidence cases such as a shell in a production container. I alert on matches and keep a fast way to disable a policy.
