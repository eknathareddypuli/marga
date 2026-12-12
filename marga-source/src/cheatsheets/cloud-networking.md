---
title: Cloud networking
summary: Address planning, routing options, filtering rules, private endpoints and the main network cost levers.
module: cloud-networking
---

## Plan the space

| Item | Guidance |
|------|----------|
| Private ranges | 10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16 |
| Environment size | A /16 each, with spare blocks |
| Subnet tiers | Public, private, isolated |
| Zones | At least three, same layout |
| Reserved per subnet | 5 in AWS and Azure, 4 in Google Cloud |

## Connecting networks

| Option | Transitive | Use for |
|--------|------------|---------|
| Peering | No | A few networks |
| Transit hub | Yes | Many networks, segmentation |
| VPN | Via hub | Quick link to on premises |
| Dedicated link | Via hub | Stable private capacity |

## Filtering

| Control | State | Level |
|---------|-------|-------|
| Security group | Stateful, allow only | Interface |
| Network ACL | Stateless, ordered allow and deny | Subnet |
| Flow logs | Records accepted and rejected flows | Interface or subnet |

## Private access

| Item | Note |
|------|------|
| Gateway endpoint | Route table target, no hourly charge |
| Interface endpoint | Private IP in your subnet, hourly and data charges |
| Private DNS | Needed so names resolve to the private IP |
| Resolver endpoints | Hybrid DNS forwarding |

## Cost levers

| Charge | Reduce by |
|--------|-----------|
| NAT processing | Endpoints, image cache |
| Cross zone | Topology aware routing |
| Internet egress | CDN, compression, private links |

## Handy commands

```bash
dig +short NAME
```

```bash
aws ec2 describe-route-tables
```

```bash
aws ec2 describe-security-groups
```

## Network warnings

> **Warning:** Overlapping address ranges cannot be connected later without translation. Plan ranges before you build.

> **Warning:** Never open a database or admin port to 0.0.0.0/0. Use private paths and a bastion or session manager.

> **Warning:** Peering is not transitive. A route in one direction is not enough, so check the return path.

> **Warning:** NAT gateways charge for every gigabyte. Use endpoints for provider services and cache images.

## More commands

```bash
aws ec2 describe-vpc-endpoints
```

```bash
aws ec2 describe-nat-gateways
```

```bash
aws ec2 describe-flow-logs
```
