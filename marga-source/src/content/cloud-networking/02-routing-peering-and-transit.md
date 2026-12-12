---
title: Routing, peering and transit
minutes: 13
summary: Connect networks with route tables, peering and transit gateways, and know which designs are transitive, which scale, and which can create loops or blind spots.
---

Once you have more than one network, the question is how they talk. The options differ in cost, scale and in one property that matters a lot: whether traffic can pass through a network to reach a third one.

## What you will learn

- How route tables decide where packets go
- Peering and why it is not transitive
- Transit hubs and hub and spoke
- VPN and dedicated links to on premises
- Troubleshooting a path

## Route tables

Every subnet has a route table that maps destination ranges to a next hop. The **most specific** matching route wins. A local route covers the network itself. A default route to a NAT or an internet gateway sends everything else outward. Peering, transit and VPN attach as targets in the table. Most connectivity problems are a missing route in one direction, so always check both the forward and the return path.

## Peering

**Peering** connects two networks directly. It is simple, has no extra hop and often has no hourly charge. But it is **not transitive**: if A peers with B and B peers with C, A cannot reach C through B. For N networks that all need to talk, you need N times N minus one over two connections, which grows fast. Peering also needs non overlapping ranges and routes added on both sides.

## Transit hubs

A **transit gateway** in AWS, a virtual WAN hub in Azure or a Network Connectivity Center hub in Google Cloud acts as a central router. Each network attaches once, and route tables on the hub control who can reach whom. This is **hub and spoke**, and it is transitive by design. It adds an hourly charge per attachment and a per gigabyte processing charge, and it gives one place to apply segmentation and inspection.

```hcl
resource "aws_ec2_transit_gateway" "main" {
  description                     = "core"
  default_route_table_association = "disable"
  default_route_table_propagation = "disable"
}

resource "aws_ec2_transit_gateway_vpc_attachment" "prod" {
  transit_gateway_id = aws_ec2_transit_gateway.main.id
  vpc_id             = aws_vpc.prod.id
  subnet_ids         = aws_subnet.tgw[*].id
}
```

Turning off the default association and propagation means nothing connects until you create explicit route tables, which is a safer start for production and non production separation.

## Segmentation

Use separate hub route tables to keep groups apart. Production spokes route to shared services, but not to development. Inspection firewalls sit in a dedicated spoke, and routes force traffic between segments through them. Write the allowed paths down as a matrix and compare it with what the routes allow.

## On premises

A **site to site VPN** gives an encrypted tunnel over the internet, is quick to set up and is limited in bandwidth and consistency. A **dedicated connection**, such as Direct Connect, ExpressRoute or Interconnect, gives private, stable capacity at a higher cost and longer lead time. Use two of them, in different locations, and consider a VPN as backup. Exchange routes with BGP, and filter what you advertise so a mistake does not pull the whole internet through your link.

## Troubleshooting a path

Walk the path in order. Does the source subnet route to the destination range? Does the next hop have a route back? Do security groups and network ACLs allow it in both directions? Is DNS returning the address you expect? Cloud tools such as AWS Reachability Analyzer, Azure Network Watcher and Google Connectivity Tests simulate the path and point to the blocking rule, so use them before guessing.

```diagram
title: Routing, peering and transit
node: a | Spoke A | 0 | 0 | Route to hub. | Missing return route. | service
node: h | Transit hub | 1 | 1 | Route tables per segment. | Everything connected. | edge
node: b | Spoke B | 0 | 2 | Route to hub. | Overlapping range. | service
node: o | On premises | 2 | 1 | VPN or dedicated link. | Single link. | external
edge: a | h
edge: b | h
edge: h | o
```

## Incident: Reachable one way only

> **Incident:** A new service could call a database in another network, but the replies never arrived.

```console
$ aws ec2 describe-route-tables --route-table-ids rtb-0data1111 --query 'RouteTables[].Routes[].[DestinationCidrBlock,GatewayId,TransitGatewayId]' --output text
10.40.0.0/16	local	None
(this is a simulated illustration, not a real incident)
```

The data network had a local route only, and no route to the new application range through the hub. Requests arrived, but replies had nowhere to go. The team added the route, put the check for return routes in the onboarding checklist, and used Reachability Analyzer in the pipeline for new attachments.

## Common mistakes

- Expecting peering to be transitive
- Adding a route in one direction only
- Attaching production and development to the same hub table
- A single VPN or link to on premises
- Advertising more routes than intended over BGP

```quiz
Q: Which route wins when several match?
+ The most specific
- The first created :: No.
- The widest :: No.
- A random one :: No.
> Longest prefix match.

Q: Why is peering a poor fit for many networks?
+ It is not transitive, so connections grow quickly
- It is encrypted :: Not a problem.
- It is too fast :: No.
- It needs a VPN :: No.
> A hub scales better.

Q: What does disabling default route table association on a transit hub do?
+ Nothing connects until you create explicit routes
- Deletes the hub :: No.
- Opens everything :: Opposite.
- Encrypts traffic :: No.
> It supports segmentation.

Q: What is a first step when a path fails?
+ Check routes in both directions
- Restart the VM :: Not first.
- Change the region :: No.
- Delete the subnet :: No.
> Many failures are return paths.
```

```cards
Route table :: Maps destination ranges to next hops
Peering :: A direct, non transitive link between two networks
Transit gateway :: A central router for many networks
BGP :: Protocol for exchanging routes
Hub and spoke :: Networks attached to one central router
```
