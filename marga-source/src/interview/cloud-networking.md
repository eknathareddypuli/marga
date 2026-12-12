## How do you plan address space for a new cloud environment?
level: junior
I take a unique range from a central plan, usually a /16 from 10.0.0.0/8, split into subnets per tier and per zone with spare blocks. Overlapping ranges cannot be connected later, so every network that might talk to another needs a unique range, including on premises sites.

## Why is VPC peering a poor choice for many networks?
level: mid
Peering is not transitive, so each pair needs its own connection and the count grows quickly, and routes must be added on both sides. A transit hub scales better, is transitive by design and gives one place for segmentation with route tables and inspection.

## What is the difference between a security group and a network ACL?
level: mid
A security group is stateful and attached to an interface, so replies to allowed requests are allowed automatically, and rules only allow. A network ACL is stateless, attached to a subnet and ordered, so I must allow both directions including ephemeral ports. Security groups are the main control.

## A service in a private subnet cannot reach an object store after you added an endpoint. What do you check?
level: senior
Whether the name resolves to the endpoint private address from inside the network, which needs private DNS, then the endpoint security group allows the clients on port 443 in every subnet, and the route tables or endpoint policy. I test from each zone with dig and curl.

## How would you cut a high network bill?
level: senior
Group flow logs and cost reports by usage type and talker to find the biggest paths, then use endpoints instead of NAT for provider services, keep chatty traffic zone local with topology aware routing, cache and compress at the edge, and use private links for large partner transfers.
