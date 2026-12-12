## The two networks that could not be joined
level: mid
An acquisition could not be connected because both networks used 10.0.0.0/16.

```text
$ aws ec2 create-vpc-peering-connection --vpc-id vpc-0aaa1111 --peer-vpc-id vpc-0bbb2222
An error occurred (InvalidParameterValue) when calling the CreateVpcPeeringConnection operation: Overlapping CIDR blocks
```
? What process prevents this?
+ A central address plan that allocates unique ranges before any network is built
- Use the default range everywhere
- Translate addresses forever
why: Unique ranges are a precondition for connecting networks.

## Reachable one way only
level: mid
A new service could call a database in another network but the replies never arrived.

```text
$ aws ec2 describe-route-tables --route-table-ids rtb-0data1111 --query 'RouteTables[].Routes[].[DestinationCidrBlock,GatewayId,TransitGatewayId]' --output text
10.40.0.0/16	local	None
```
? What is the likely cause?
+ The data network has no route back to the application range through the hub
- The database is down
- The replies are encrypted
why: Both directions need routes, so check the return path.

## The database open to the world
level: senior
A security group rule opened PostgreSQL to 0.0.0.0/0 for a week.

```text
$ aws ec2 describe-security-groups --group-ids sg-0db123 --query 'SecurityGroups[].IpPermissions[].IpRanges[].CidrIp' --output text
0.0.0.0/0
```
? What control prevents a repeat?
+ A policy check that blocks public database ports and a private path for administration
- Remind engineers to be careful
- Turn off flow logs
why: Automated checks catch what reviews miss.

## Image pulls failing after an endpoint was added
level: mid
Nodes could not pull images after an endpoint was created with private DNS.

```text
$ dig +short api.ecr.eu-west-1.amazonaws.com
10.20.4.37
$ curl -sS --max-time 5 https://api.ecr.eu-west-1.amazonaws.com/ -o /dev/null -w '%{http_code}\n'
000
```
? What should you check?
+ The endpoint security group allows the nodes on port 443 from every subnet
- Remove private DNS
- Restart the nodes only
why: The name pointed at the endpoint, but the group did not allow all clients.

## A backup job that cost more than the servers
level: mid
A nightly job copying data through a NAT gateway doubled the network bill.

```text
$ aws ce get-cost-and-usage --time-period Start=2026-11-01,End=2026-12-01 --granularity MONTHLY --metrics UnblendedCost --group-by Type=DIMENSION,Key=USAGE_TYPE --filter '{"Dimensions":{"Key":"SERVICE","Values":["Amazon Elastic Compute Cloud - Compute"]}}' --query 'ResultsByTime[0].Groups[?contains(Keys[0], `NatGateway-Bytes`)].Metrics.UnblendedCost.Amount' --output text
18420.55
```
? What reduces the cost?
+ Compress the data and use a private link or endpoint instead of NAT
- Run the job twice a day
- Add another NAT gateway
why: NAT charges per gigabyte, so avoid it for bulk traffic.
