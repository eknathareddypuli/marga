---
title: Private endpoints and hybrid DNS
minutes: 12
summary: Reach cloud services and other networks over private addresses with endpoints, and make names resolve correctly between cloud and on premises.
---

Many cloud services have public addresses by default. Private endpoints let your workloads use them without crossing the internet, and private DNS makes the names point to the private addresses. Most outages here are about DNS, not about the endpoint.

## What you will learn

- Gateway and interface endpoints
- Private Link style services across accounts
- Private DNS zones and split horizon
- Hybrid resolution with conditional forwarding
- Debugging name resolution

## Why private endpoints

Without an endpoint, a workload in a private subnet reaches an object storage service by going out through a NAT gateway to the public address. That traffic leaves your network, is billed for NAT processing and is harder to restrict. With an endpoint the traffic stays on the provider's network and enters your subnets through a private address, and you can write policies that allow only your own buckets.

## Two kinds

A **gateway endpoint**, offered in AWS for object storage and a key value database, is a route table target and has no hourly or processing charge. An **interface endpoint**, also called Private Link, places a network interface with a private IP in your subnet for a service, and has an hourly and a per gigabyte charge for each zone. Azure Private Endpoint and Google Private Service Connect work like interface endpoints. They also let you publish your own service to other accounts and tenants privately, without peering whole networks.

```hcl
resource "aws_vpc_endpoint" "s3" {
  vpc_id            = aws_vpc.main.id
  service_name      = "com.amazonaws.eu-west-1.s3"
  vpc_endpoint_type = "Gateway"
  route_table_ids   = aws_route_table.private[*].id
}

resource "aws_vpc_endpoint" "ecr_api" {
  vpc_id              = aws_vpc.main.id
  service_name        = "com.amazonaws.eu-west-1.ecr.api"
  vpc_endpoint_type   = "Interface"
  subnet_ids          = aws_subnet.private[*].id
  security_group_ids  = [aws_security_group.endpoints.id]
  private_dns_enabled = true
}
```

## Private DNS

An interface endpoint is useful only if the service name resolves to its private address inside your network. Providers offer a **private DNS** option that overrides the public name in your network. Without it, applications keep resolving the public address and bypass the endpoint, or fail where the public path is blocked. Check the answer from inside the network with `dig`, and make sure the endpoint's security group allows the clients on port 443.

## Split horizon

You often want the same name to resolve differently inside and outside, such as `api.example.com` returning a public load balancer address to the internet and a private one to internal clients. A **private hosted zone** attached to your networks answers internal queries, and the public zone answers everyone else. Keep both zones in code and document which records exist in each, since a record missing from the private zone hides the public one inside.

## Hybrid DNS

On premises systems need to resolve cloud private names, and cloud workloads need to resolve on premises names. Use **resolver endpoints**: an inbound endpoint gives on premises DNS servers an address to forward cloud zones to, and an outbound endpoint with forwarding rules sends queries for corporate zones to on premises servers. Share the rules across networks through your hub so each environment does not build its own. Remember that this path depends on the link and on the DNS servers, so make both redundant.

## Debugging names

Compare what the application sees with what you expect. Run `dig` from a host inside the same network, check the resolver address in `/etc/resolv.conf`, look for a search domain that adds a suffix, and check the time to live of cached answers. In Kubernetes, remember that CoreDNS forwards to the node's resolver, so a wrong private zone shows up in every pod.

```console
$ dig +short ecr.api.eu-west-1.amazonaws.com
10.20.4.37
10.20.5.41
(this is a simulated illustration, not a real incident)
```

```diagram
title: Private endpoints and hybrid DNS
node: p | Private subnet | 0 | 1 | Workloads with no public IP. | NAT used for everything. | service
node: e | Endpoint | 1 | 0 | Private address for a service. | Security group blocks 443. | edge
node: d | Private DNS zone | 1 | 2 | Names resolve to private IPs. | Public answer returned. | store
node: o | On premises DNS | 2 | 2 | Conditional forwarding. | Single server. | external
edge: p | e
edge: p | d
edge: d | o
```

## Incident: Image pulls failing after an endpoint was added

> **Incident:** After adding an endpoint, nodes could not pull images because the name resolved to an address the nodes could not reach.

```console
$ dig +short api.ecr.eu-west-1.amazonaws.com
10.20.4.37
$ curl -sS --max-time 5 https://api.ecr.eu-west-1.amazonaws.com/ -o /dev/null -w '%{http_code}\n'
000
(this is a simulated illustration, not a real incident)
```

Private DNS was enabled and the name pointed at the endpoint, but the endpoint's security group allowed only one subnet. Nodes in the other zones timed out. The group was changed to allow the whole VPC range on port 443, and a test of the endpoint from every subnet was added to the module.

## Common mistakes

- Creating an endpoint without private DNS
- An endpoint security group that blocks clients
- One DNS server for hybrid resolution
- Different answers inside and outside with no documentation
- Sending all storage traffic through NAT

```quiz
Q: Which endpoint type is a route table target with no hourly charge in AWS?
+ Gateway endpoint
- Interface endpoint :: Has hourly and data charges.
- NAT gateway :: Has charges.
- Peering :: Different feature.
> It exists for object storage and a key value database.

Q: Why enable private DNS on an interface endpoint?
+ So the service name resolves to the private address
- To encrypt traffic :: Not the purpose.
- To lower latency only :: Not the purpose.
- To remove security groups :: No.
> Otherwise clients use the public path.

Q: What is split horizon DNS?
+ The same name answers differently inside and outside
- Two names for one host :: No.
- DNS over HTTPS :: No.
- A backup resolver :: No.
> A private zone overrides for internal clients.

Q: What does an outbound resolver endpoint do?
+ Forwards queries for chosen domains to other DNS servers
- Blocks DNS :: No.
- Caches images :: No.
- Creates routes :: No.
> It is used for on premises zones.
```

```cards
Gateway endpoint :: A route table target for certain services
Interface endpoint :: A private network interface for a service
Private DNS :: Names that resolve to private addresses
Split horizon :: Different answers for internal and external clients
Conditional forwarding :: Sending queries for a domain to chosen servers
```
