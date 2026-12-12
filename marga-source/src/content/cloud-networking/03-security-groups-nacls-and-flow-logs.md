---
title: Security groups, NACLs and flow logs
minutes: 12
summary: Control traffic with stateful security groups and stateless network ACLs, and use flow logs to see what was allowed, what was rejected and why.
---

Cloud networks filter traffic at two layers, and a third tool, flow logs, tells you what actually happened. Understanding the difference between stateful and stateless filtering is the key to both security and debugging.

## What you will learn

- Stateful and stateless filtering
- Security groups as the main control
- Network ACLs as a coarse guard
- Reading flow logs
- Rules that grow into a mess and how to avoid it

## Security groups

A **security group** attaches to a network interface or instance and is **stateful**: if you allow a request in, the reply is allowed out automatically, with no rule needed. Rules only allow, and everything not allowed is denied. A rule can name another security group as its source instead of an address range, which means "anything in the web group may reach the database on port 5432" and keeps working as instances come and go. Design groups by role, not by address.

```hcl
resource "aws_security_group" "db" {
  name   = "db"
  vpc_id = aws_vpc.main.id
}

resource "aws_vpc_security_group_ingress_rule" "db_from_app" {
  security_group_id            = aws_security_group.db.id
  referenced_security_group_id = aws_security_group.app.id
  ip_protocol                  = "tcp"
  from_port                    = 5432
  to_port                      = 5432
}
```

## Network ACLs

A **network ACL** attaches to a subnet and is **stateless**: you must allow the request and the reply, including the high numbered ephemeral ports for return traffic. Rules are numbered, evaluated in order, and can allow or deny. NACLs are useful for a broad block, such as denying a known bad range for a whole subnet, and for a second layer of defence. Do not use them as your main control, because stateless rules are easy to get wrong.

## Equivalents

Azure uses network security groups for both roles, attached to subnets or interfaces, with priorities and allow or deny rules. Google Cloud uses VPC firewall rules and firewall policies with tags or service accounts as targets. The model is similar: be explicit, reference identities rather than addresses where possible, and keep the default as deny.

## Flow logs

**Flow logs** record accepted and rejected connections at the interface or subnet level: source, destination, ports, protocol, bytes and the action. They do not contain payloads. Turn them on for every production network, send them to storage, and query them when something fails or when you investigate an incident. They cost money by volume, so sample or filter for busy networks, and set retention.

```text
2 123456789012 eni-0a1b2c3d 10.20.1.5 10.20.9.12 44321 5432 6 10 840 1700000000 1700000060 REJECT OK
```

That line reads: version 2, account, interface, source 10.20.1.5, destination 10.20.9.12, source port 44321, destination port 5432, protocol 6 which is TCP, 10 packets, 840 bytes, start and end times, and a REJECT. A rejected connection to port 5432 means a rule or an ACL is blocking the database path.

## Querying logs

Put flow logs into a table you can query with your log service or a data warehouse.

```sql
SELECT srcaddr, dstaddr, dstport, count(*) AS rejects
FROM vpc_flow_logs
WHERE action = 'REJECT'
GROUP BY srcaddr, dstaddr, dstport
ORDER BY rejects DESC
LIMIT 20;
```

## Keeping rules clean

Rule sets rot. Name every rule with an owner or purpose, avoid rules that open 0.0.0.0/0 except for public load balancers, close administrative ports such as SSH and RDP in favour of session managers, review unused rules using flow logs, and manage everything as code so changes are reviewed. Use policy checks to block a security group that opens a database to the world.

```diagram
title: Security groups, NACLs and flow logs
node: n | Network ACL | 0 | 1 | Stateless, subnet level. | Return ports forgotten. | security
node: s | Security group | 1 | 1 | Stateful, per interface. | Open to the world. | security
node: i | Instance or pod | 2 | 1 | The workload. | Unreviewed rule. | service
node: f | Flow logs | 1 | 2 | Accepted and rejected flows. | Not enabled. | observe
edge: n | s
edge: s | i
edge: s | f
```

## Incident: The database open to the world

> **Incident:** A security group rule opened PostgreSQL to 0.0.0.0/0 for a week.

```console
$ aws ec2 describe-security-groups --group-ids sg-0db123 --query 'SecurityGroups[].IpPermissions[].IpRanges[].CidrIp' --output text
0.0.0.0/0
(this is a simulated illustration, not a real incident)
```

An engineer opened the port for a test and forgot it. Flow logs showed connection attempts from unknown addresses. The team closed the rule, rotated the database credentials as a precaution, added a policy check that blocks public database ports, and moved the administration path to a private endpoint.

## Common mistakes

- Using NACLs as the main control
- Forgetting ephemeral return ports in a stateless rule
- Rules based on addresses instead of groups
- Flow logs turned off in production
- Temporary rules that become permanent

```quiz
Q: What does stateful filtering mean?
+ Replies to allowed requests are allowed automatically
- Rules are stored in a database :: No.
- Rules never change :: No.
- All traffic is blocked :: No.
> Security groups track connections.

Q: What attaches to a subnet and is stateless?
+ A network ACL
- A security group :: Stateful and per interface.
- A route table :: Not a filter.
- A load balancer :: No.
> You must allow both directions.

Q: What do flow logs contain?
+ Source, destination, ports and action, not payloads
- Packet contents :: Not included.
- Passwords :: No.
- Images :: No.
> They are metadata about connections.

Q: Why reference a security group as a source?
+ It keeps working as instances change
- It is faster :: Not the reason.
- It hides logs :: No.
- It disables rules :: No.
> Identities beat addresses.
```

```cards
Security group :: Stateful allow rules attached to an interface
Network ACL :: Stateless numbered rules on a subnet
Flow log :: A record of accepted and rejected connections
Ephemeral ports :: High numbered ports used for return traffic
Default deny :: Traffic is blocked unless a rule allows it
```
