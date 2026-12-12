---
title: Egress, NAT and network cost
minutes: 12
summary: Find where network traffic costs money, from NAT processing and cross zone transfer to internet egress, and cut the bill without losing reliability.
---

Networking is the quiet part of the cloud bill. You pay for gigabytes that cross a zone, a region, a NAT gateway or the boundary of the cloud, and these charges grow with traffic without any change to the servers. Knowing the rules lets you design them out.

## What you will learn

- The main kinds of network charges
- Why NAT gateways are expensive
- Cross zone and cross region traffic
- Ways to reduce egress
- How to find the traffic that costs the most

## The charges

Prices vary by provider and change, so always check the current price list, but the shape is stable. Traffic **into** the cloud is usually free. Traffic between services in the same zone over private addresses is usually free. Traffic **between zones** in a region is charged per gigabyte in each direction on most clouds. Traffic **between regions** costs more. Traffic **out to the internet**, called egress, costs the most per gigabyte, with volume discounts. Traffic through managed gateways such as NAT gateways, transit gateways and load balancers adds a processing charge per gigabyte on top.

## NAT gateways

A NAT gateway lets private instances reach the internet. It has an hourly charge, and a per gigabyte processing charge for everything that passes through, including traffic to the cloud provider's own services if you do not use endpoints. A common surprise is a large nightly job pulling container images or backups through NAT. Remedies are gateway and interface endpoints for the provider's services, a pull through cache for container images inside the network, and sending bulk jobs through a path that is cheaper for them.

## Cross zone traffic

Spreading replicas across zones is right for availability, but chatty services that call each other across zones pay for it, and a database replicated across zones pays for every write. Reduce it with topology aware routing, where a service prefers endpoints in its own zone, with local caches, and with batching. Keep availability first and use zone aware routing only when there are enough healthy endpoints in each zone.

```yaml
apiVersion: v1
kind: Service
metadata:
  name: catalog
  namespace: shop
  annotations:
    service.kubernetes.io/topology-mode: Auto
spec:
  selector:
    app: catalog
  ports:
    - port: 80
      targetPort: 8080
```

## Internet egress

Reduce the bytes that leave. Put a content delivery network in front of static and cacheable content, since its egress rate is lower and it serves from the edge. Compress responses. Keep logs and metrics inside the cloud rather than shipping them out to a third party service in raw form. Check which third party services your workloads call and how much they send. For large data exchanges with a partner, ask about private links or exchange points, which often have cheaper rates.

## Finding the cost

You cannot cut what you cannot see. Turn on flow logs and tag them with the workload, then group bytes by source, destination and path type. Use the cloud's cost reports and break the network line down by usage type, for example NAT processing, inter zone and internet egress. In Kubernetes, use a cost tool that attributes traffic to namespaces and workloads. Review the top five talkers monthly and fix the biggest.

```sql
SELECT srcaddr, dstaddr, sum(bytes) / 1073741824.0 AS gib
FROM vpc_flow_logs
WHERE action = 'ACCEPT'
GROUP BY srcaddr, dstaddr
ORDER BY gib DESC
LIMIT 10;
```

## Design for the bill

When you draw an architecture, mark each arrow with the kind of path it uses and estimate the gigabytes per month. A diagram with an unlabeled arrow between zones hides a recurring cost. Prefer private endpoints for provider services, caches near consumers, and compressing and batching on busy paths. Revisit after launch with real numbers.

```diagram
title: Egress, NAT and network cost
node: w | Workloads | 0 | 1 | Private subnets. | Chatty across zones. | service
node: n | NAT gateway | 1 | 0 | Hourly plus per GB. | Carries everything. | edge
node: e | Endpoints | 1 | 1 | Private path to provider services. | Not created. | edge
node: c | CDN | 1 | 2 | Cheaper egress for content. | Not cached. | edge
node: i | Internet | 2 | 1 | Most expensive path. | Unmonitored. | external
edge: w | n
edge: w | e
edge: w | c
edge: n | i
edge: c | i
```

## Incident: A backup job that cost more than the servers

> **Incident:** A nightly job copying data to a third party service through a NAT gateway doubled the network bill.

```console
$ aws ce get-cost-and-usage --time-period Start=2026-11-01,End=2026-12-01 --granularity MONTHLY --metrics UnblendedCost --group-by Type=DIMENSION,Key=USAGE_TYPE --filter '{"Dimensions":{"Key":"SERVICE","Values":["Amazon Elastic Compute Cloud - Compute"]}}' --query 'ResultsByTime[0].Groups[?contains(Keys[0], `NatGateway-Bytes`)].Metrics.UnblendedCost.Amount' --output text
18420.55
(this is a simulated illustration, not a real incident)
```

The job sent uncompressed data through NAT every night. The team compressed and deduplicated the data, used a private link offered by the third party, and added an alert for NAT processing charges.

## Common mistakes

- Sending provider service traffic through NAT
- Ignoring cross zone traffic of chatty services
- Raw logs shipped out of the cloud
- No cost view broken down by usage type
- Architecture diagrams with no data volumes

```quiz
Q: Which traffic is usually the most expensive per gigabyte?
+ Internet egress
- Same zone private traffic :: Usually free.
- Inbound traffic :: Usually free.
- Local loopback :: Free.
> Check the current price list.

Q: How can you cut NAT processing charges for provider services?
+ Use gateway and interface endpoints
- Add more NAT gateways :: Costs more.
- Disable logging :: No.
- Use bigger instances :: No.
> Traffic stays on private paths.

Q: What does topology aware routing aim to do?
+ Keep traffic inside the same zone when possible
- Encrypt traffic :: No.
- Add replicas :: No.
- Remove load balancers :: No.
> It lowers cross zone charges.

Q: How do you find the biggest traffic costs?
+ Group flow logs and cost reports by usage type and talker
- Guess :: No.
- Wait for the invoice only :: Too late.
- Remove all tags :: No.
> Measure by path and workload.
```

```cards
Egress :: Traffic leaving the cloud to the internet
NAT gateway :: Lets private hosts reach out, billed per GB
Cross zone traffic :: Traffic between availability zones
Topology aware routing :: Preferring endpoints in the same zone
Usage type :: The billing category of a charge
```
