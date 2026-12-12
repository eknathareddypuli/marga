## What are RPO and RTO and who sets them?
level: junior
RPO is how much data you can afford to lose, measured as time. RTO is how long the service may be down. The owner of the business impact sets them, not the platform team, and both get more expensive as they approach zero, so each service gets a tier that meets its numbers.

## Do you back up etcd on a managed Kubernetes service?
level: mid
No, because the provider operates etcd and I cannot reach it. I keep manifests in Git, use a tool such as Velero for objects and volumes, and back up databases separately. On a self managed cluster I snapshot etcd on a schedule, verify it and copy it off the node.

## How would you test a Velero restore safely?
level: mid
Restore the latest completed backup into another namespace using namespace mappings, or into a scratch cluster, wait for readiness and run a smoke test and a data freshness check. I record the time taken and compare it with the RTO, then delete the scratch environment.

## Why are volume snapshots not a full backup strategy?
level: mid
Many are stored in the same storage system, account and region as the volume, so losing any of them loses the snapshots too. They are good for quick rollback. I keep a second copy elsewhere, with database level backups or cross region copies, and check the deletion policy.

## How do you run a regional failover?
level: senior
A named person declares it, writes stop in the failed region if reachable, data stores are promoted first, the application tier scales up and is checked, and then traffic moves with DNS or a global load balancer set to a low TTL beforehand. I check keys, images and quotas in advance and plan failback.
