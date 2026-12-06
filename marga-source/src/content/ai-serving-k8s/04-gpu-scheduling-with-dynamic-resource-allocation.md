---
title: GPU scheduling with Dynamic Resource Allocation
minutes: 13
summary: Request GPUs with ResourceClaims and DeviceClasses instead of a plain count, share devices where safe, and understand what changed from device plugins.
---

The classic way to get a GPU is to ask for a count such as nvidia.com/gpu: 1. That cannot say which GPU, or share one between pods. Dynamic Resource Allocation, called DRA, gives a richer model, and it became generally available in Kubernetes 1.34.

## What you will learn

- The limits of device plugins and counts
- DeviceClass, ResourceSlice and ResourceClaim
- Claims and claim templates in a pod
- Sharing and partitioning devices
- Rolling out DRA safely

## Why counts fall short

With a device plugin a node advertises a number of GPUs. A pod asks for a number. The scheduler cannot tell a small GPU from a large one, cannot ask for a certain memory size, and cannot give half a GPU to two pods.

## The objects

A **DeviceClass** defines a kind of device and a selector. A driver publishes **ResourceSlices** that list the devices on each node with their attributes, such as memory. A **ResourceClaim** is a request for devices that match a class and conditions. The scheduler picks a node where a matching device is free, and the driver prepares it for the pod.

```yaml
apiVersion: resource.k8s.io/v1
kind: ResourceClaimTemplate
metadata: { name: big-gpu, namespace: ml }
spec:
  spec:
    devices:
      requests:
        - name: gpu
          exactly:
            deviceClassName: gpu.example.com
            selectors:
              - cel: { expression: 'device.capacity["memory"].compareTo(quantity("40Gi")) >= 0' }
```

## Using a claim

A pod lists the claim in `spec.resourceClaims` and refers to it from a container. A **claim template** creates a claim for each pod, which suits replicas. A shared claim lets several pods use the same device where the driver allows it.

## Sharing and splitting

Drivers can offer partitions of a device and allow sharing, so small models do not each take a whole GPU. Check driver support and isolation guarantees before you share devices between teams.

```diagram
title: How a pod gets a device through DRA
node: drv | Device driver | 0 | 1 | Publishes slices. | Driver down hides devices. | process
node: slice | ResourceSlice | 1 | 1 | Lists devices. | Stale entries. | store
node: claim | ResourceClaim | 2 | 1 | Asks by property. | Too strict never schedules. | process
node: pod | Pod | 3 | 1 | Uses the device. | Stuck pending. | service
edge: drv | slice
edge: slice | claim
edge: claim | pod
```

## Incident: Small GPU for a big job

> **Incident:** A job failed with out of memory while a larger GPU was free elsewhere.

```console
$ kubectl get resourceclaim -n ml
NAME STATE AGE
train-1-gpu allocated,reserved 4m
$ kubectl describe pod train-1 | grep -A2 Events
Warning FailedScheduling cannot allocate all claims
(this is a simulated illustration, not a real incident)
```

A cluster mixed GPUs with different memory sizes. Jobs asked for one GPU by count, and the scheduler placed a large model job on a node with a small card. The job ran out of memory and failed while a bigger GPU sat idle. The team moved to claims that required at least forty gigabytes, and the scheduler placed jobs only on matching devices.

## Common mistakes

- Requesting a bare count when the model needs a minimum memory size
- Writing a claim so strict that nothing can match
- Sharing devices between teams without checking isolation
- Enabling the feature without testing the driver version

```quiz
Q: What can DRA express that a count cannot?
+ Which device, by properties such as memory
- Only the node name :: No.
- Pod labels :: No.
- Image names :: No.
> Claims select devices by attributes.

Q: What does a ResourceSlice hold?
+ The devices a driver publishes for a node
- Pod logs :: No.
- Secrets :: No.
- Image layers :: No.
> Slices list devices and their attributes.

Q: What does a claim template do?
+ Creates a claim for each pod
- Deletes devices :: No.
- Builds images :: No.
- Encrypts GPUs :: No.
> It suits replicas that each need a device.

Q: What must you check before sharing devices?
+ Driver support and isolation guarantees
- The pod name :: No.
- The cluster name :: No.
- The Git branch :: No.
> Sharing depends on what the driver can isolate.
```

```cards
DRA :: Dynamic Resource Allocation for devices
DeviceClass :: A kind of device and its selector
ResourceClaim :: A request for matching devices
ResourceSlice :: A list of devices on a node
```
