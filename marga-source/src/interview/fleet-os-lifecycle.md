## What is an immutable operating system?
level: junior
It is an operating system with a read only root file system, delivered as a complete image and updated by replacing that image, not by changing packages. Examples are Flatcar, Fedora CoreOS, Talos and Bottlerocket. It removes drift and reduces attack surface, but there is little or no shell, so logging and management through an API must be planned.

## How do A/B updates work?
level: mid
The disk has two system slots. The update is written to the idle slot, the machine reboots into it and health checks decide whether to keep it. If the new image fails to boot or fails the checks, the bootloader returns to the old slot automatically. Downloading is safe at any time, and the reboot is the event I control.

## How do you stop a cluster rebooting all its nodes at once?
level: mid
I separate staging from rebooting and use a lock that lets only one node, or a few per failure domain, reboot at a time, such as Kured in Kubernetes. The node is cordoned and drained first. I also keep a small canary group on an earlier channel and set update windows, so problems show up before the whole fleet changes.

## How would you design updates for 600 shops with poor links?
level: senior
Devices pull updates when they have a link, download in resumable pieces, check hashes and signatures, install to a spare slot and switch in one step with automatic rollback. The shop works offline. I add jitter to retries, roll out by site groups with success thresholds and keep an out of band path such as a cellular modem. Replacement hardware must configure itself when plugged in.

## What limits datacentre capacity?
level: mid
Space, power, cooling and network ports. Power and cooling often run out first, because dense servers use many kilowatts per rack. I track kilowatts per row and feed, forecast with growth and retirements, add a margin of around twenty percent and include hardware lead times, which can be months.

## How do you decide between owning hardware and renting cloud capacity?
level: senior
I compare total cost per unit of work at expected utilisation: for owned hardware, purchase, power, space, support, spares and people, and for cloud, committed prices, storage and egress. Steady, high utilisation workloads often favour owning. Spiky or uncertain ones favour renting. I test the model at low and high utilisation and revisit it with real data.

## What makes a private cloud more than virtualisation?
level: mid
A self service API, multi tenancy with quotas and a service catalogue of compute, network, storage, identity and images. Users create resources without tickets. I define the services first and then choose a platform such as OpenStack, VMware or a Kubernetes based design, and I run the control plane as production software with redundancy and an upgrade plan.

## What do you check in a colocation contract?
level: mid
Power commitment and density, behaviour on one power feed, remote hands tasks, response times and fees, cross-connect cost and carrier options, service level credits and exclusions, access rules, liability and exit terms. I visit the site first and write clear task instructions with labelled racks so remote hands can work without guessing.
