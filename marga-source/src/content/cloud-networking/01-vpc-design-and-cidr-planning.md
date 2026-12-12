---
title: VPC design and CIDR planning
minutes: 13
summary: Plan address space, subnets, zones and tiers for a cloud network on AWS, Azure and Google Cloud so that growth, peering and Kubernetes do not force a rebuild.
---

The network is the one part of a cloud design that is painful to change later. Address ranges that overlap cannot be connected, and subnets that are too small cannot hold the cluster you add next year. Ten minutes of planning saves a migration.

## What you will learn

- Private ranges and how much space to reserve
- Subnet tiers and zone layout
- How the three clouds differ in scope
- What Kubernetes and serverless services consume
- A simple allocation scheme

## Address space

Private networks use the ranges 10.0.0.0/8, 172.16.0.0/12 and 192.168.0.0/16 from RFC 1918. Choose from the large 10.0.0.0/8 block, and keep a registry of what each team and environment uses. Two networks that overlap cannot be peered or joined by a transit router without translation, so every network that might ever talk to another needs a unique range. This includes on premises sites and partner connections.

## How much space

A common mistake is a /24 for a whole environment. Cloud providers reserve a few addresses in each subnet, five in AWS and Azure and four in Google Cloud, and managed services each take addresses. A Kubernetes cluster that gives every pod a VPC address, as the AWS and Azure native networking modes do, can use thousands. Plan a /16 for a production environment, /20 or /19 subnets for node and pod networks, and keep a spare block free in every range for growth.

```console
$ python3 -c "import ipaddress; n=ipaddress.ip_network('10.20.0.0/16'); print([str(s) for s in list(n.subnets(new_prefix=19))[:4]])"
['10.20.0.0/19', '10.20.32.0/19', '10.20.64.0/19', '10.20.96.0/19']
(this is a simulated illustration, not a real incident)
```

## Tiers and zones

Build the same layout in at least three availability zones. Typical tiers are a **public** subnet for load balancers and NAT, a **private** subnet for applications, and an **isolated** subnet for data stores with no route to the internet. Subnets are the unit of routing and of network ACLs, so group by what needs the same rules. A layout that is identical across zones makes failover and automation simple.

## Scope differs by cloud

In AWS a VPC lives in one region and a subnet lives in one availability zone. In Azure a virtual network lives in one region and a subnet spans all zones of that region. In Google Cloud a VPC network is global and a subnet lives in one region. These differences change how many networks you need and how you connect regions, so check the model before copying a design from another cloud.

## Writing it as code

Define the network in Terraform and derive subnets from the parent range, so the plan is repeatable and visible in review.

```hcl
variable "cidr" {
  type    = string
  default = "10.20.0.0/16"
}

variable "azs" {
  type    = list(string)
  default = ["eu-west-1a", "eu-west-1b", "eu-west-1c"]
}

resource "aws_vpc" "main" {
  cidr_block           = var.cidr
  enable_dns_hostnames = true
  enable_dns_support   = true
  tags = { Name = "prod" }
}

resource "aws_subnet" "private" {
  count             = length(var.azs)
  vpc_id            = aws_vpc.main.id
  cidr_block        = cidrsubnet(var.cidr, 3, count.index)
  availability_zone = var.azs[count.index]
  tags = { Name = "private-${var.azs[count.index]}" }
}
```

## A simple scheme

Give each environment its own /16 from a master plan, for example production in 10.20.0.0/16, staging in 10.30.0.0/16 and shared services in 10.10.0.0/16. Reserve ranges for on premises and for each cloud. Write the plan in a repository and make a change to it a reviewed pull request, since address allocation is a shared resource that needs an owner.

## Secondary ranges

Some designs use a second range for pods, such as the secondary ranges of Google Kubernetes Engine or the custom networking of the AWS VPC CNI with the 100.64.0.0/10 range. This saves routable space, but the pods then need translation to reach other networks. Decide early which pods must be reachable from outside the cluster.

```diagram
title: VPC design and CIDR planning
node: m | Master address plan | 0 | 1 | One registry of all ranges. | Overlaps found late. | store
node: v | Environment network | 1 | 1 | A /16 per environment. | Too small. | service
node: pub | Public tier | 2 | 0 | Load balancers and NAT. | Everything public. | edge
node: pri | Private tier | 2 | 1 | Applications and clusters. | Short of addresses. | service
node: iso | Isolated tier | 2 | 2 | Data stores, no internet route. | Added late. | store
edge: m | v
edge: v | pub
edge: v | pri
edge: v | iso
```

## Incident: The two networks that could not be joined

> **Incident:** An acquisition could not be connected to the main network because both used 10.0.0.0/16.

```console
$ aws ec2 create-vpc-peering-connection --vpc-id vpc-0aaa1111 --peer-vpc-id vpc-0bbb2222
An error occurred (InvalidParameterValue) when calling the CreateVpcPeeringConnection operation: Overlapping CIDR blocks
(this is a simulated illustration, not a real incident)
```

Both teams had taken the default range. Renumbering a production network took months, and meanwhile traffic went through a translation layer. The company created a central address plan and now allocates ranges from it before any network is built.

## Common mistakes

- Using the default range in every environment
- Subnets too small for Kubernetes pods
- Only one availability zone
- No isolated tier for data
- No owner for address allocation

```quiz
Q: Why must connected networks have unique CIDR ranges?
+ Overlapping ranges cannot be routed to each other
- It lowers cost :: Not the reason.
- It speeds DNS :: No.
- It enables encryption :: No.
> Peering and transit need distinct ranges.

Q: What is an isolated subnet tier for?
+ Data stores with no route to the internet
- Load balancers :: Public tier.
- Bastion hosts only :: No.
- Logging only :: No.
> It reduces exposure.

Q: Which cloud has a global VPC network?
+ Google Cloud
- AWS :: Regional.
- Azure :: Regional.
- None :: Not true.
> Subnets are regional there.

Q: Why plan a large range for Kubernetes?
+ Pods can each consume a VPC address
- Nodes need public IPs :: No.
- DNS needs it :: No.
- Logs need it :: No.
> Space runs out quickly.
```

```cards
CIDR :: Notation for an address block, such as 10.20.0.0/16
RFC 1918 :: The private IPv4 ranges
Public subnet :: Subnet with a route to an internet gateway
Isolated subnet :: Subnet with no internet route
Address plan :: A registry of all ranges in use
```
