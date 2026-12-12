---
title: Unreliable links and fleet management
minutes: 13
summary: Run clusters that lose their connection for hours: image mirrors, offline installs, node tolerance settings and pull based fleet updates.
---

At the edge the network is the part you control least. A site may be offline for an hour, a day or a week, and it must keep working and must catch up when it returns. Design for that from the start instead of treating it as a rare fault.

## What you will learn

- What keeps running without the link
- Image mirrors and offline installs
- Taming eviction timers
- Pull based updates for many sites
- Observing sites you cannot reach

## Design for local first

Running pods do not need the central network. The risk is what needs to be fetched or decided: image pulls, certificate renewals, DNS names that live elsewhere, and controllers that evict pods when a node looks unhealthy. List which of these your site depends on, and remove the dependencies you can.

## Images and offline installs

If an image is not already on a node, a pod cannot start without a registry. Pre-load important images, run a local pull-through mirror at the site, and configure K3s to use it in `/etc/rancher/k3s/registries.yaml`. For sites with no internet, K3s supports an **air gapped install** from a bundle of images and the binary delivered on media or through your own channel.

```yaml
mirrors:
  docker.io:
    endpoint:
      - "https://registry.site.internal"
```

## Eviction timers

When a node stops reporting, the control plane marks it NotReady and after the default toleration of 300 seconds starts evicting its pods. For single node sites that is irrelevant, but for a site whose agents connect to a remote control plane it can cause a mass restart when the link returns. Set `tolerationSeconds` on critical Pods to a longer time, or keep the control plane on site.

## Pull based fleet updates

Pushing changes to hundreds of sites needs every site online. Use a pull model instead: each site runs a small agent such as Fleet or Argo CD that fetches its desired state when it can and applies it. A site that was offline simply catches up. Roll out in rings, a few sites first, to limit damage from a bad change.

## Seeing remote sites

Keep a minimal local view, and send a small heartbeat and a few key metrics home when the link is up. Store logs locally with limits. Alert on a site that has not checked in for longer than expected, not on every short outage.

```diagram
title: Unreliable links and fleet management
node: l | Local site | 0 | 0 | Keeps running. | Needs registry. | service
node: m | Local mirror | 1 | 0 | Serves images. | Cold cache. | store
node: p | Pull agent | 2 | 0 | Fetches state. | Stale site. | service
node: h | Heartbeat | 3 | 0 | Reports home. | Silent site. | security
edge: l | m
edge: m | p
edge: p | h
```

## Incident: The store that restarted every pod

> **Incident:** A day long link outage ended and all pods at a remote site restarted together.

```console
$ kubectl get pods -A | grep -c Terminating
42
(this is a simulated illustration, not a real incident)
(this is a simulated illustration, not a real incident)
```

The agents ran at the store while the control plane sat in the cloud. After the toleration time the cloud side evicted the pods of the NotReady nodes. The fix was to run a server on site, longer tolerations for critical Pods and a heartbeat alert instead of eviction.

## Common mistakes

- Depending on a cloud registry for pods that restart at the edge.
- Leaving default eviction timers for sites with long outages.
- Pushing updates from a central place to every site at once.
- Alerting on every short disconnection.
- Having no way to tell a silent site from a healthy one.

```quiz
Q: Why run a local pull through registry mirror at a site?
+ Pods can restart and pull images while the internet link is down
- It makes the API server faster :: It does not affect the API server.
- It encrypts etcd :: Etcd encryption is separate.
- It removes the need for images :: Images are still needed, the mirror only stores them closer.
> Image pulls are a common hidden dependency on the link.

Q: What can cause a mass restart when a link returns?
+ Pods were evicted after the node was NotReady for longer than their toleration
- The firewall deletes Pods :: Firewalls do not delete Pods.
- The kubeconfig expires immediately :: Expiry is not what evicts Pods here.
- Flannel renames Pods :: Flannel does not rename Pods.
> Eviction timers run on the control plane, so location matters.

Q: What is the benefit of a pull based fleet tool?
+ A site that was offline catches up when it reconnects
- Every site updates at the same instant :: Pull means each site updates when it can.
- No credentials are needed :: Credentials are still required.
- It removes the need for testing :: Testing and rings are still needed.
> Pull tolerates sites that are offline at rollout time.

Q: How should you alert on remote sites?
+ On a missing heartbeat for longer than expected
- On every single packet drop :: That creates noise from normal outages.
- Never :: Silent sites would go unnoticed.
- Only when a customer calls :: That is too late.
> A heartbeat distinguishes a short blip from a real loss.
```

```cards
What is an air gapped install? :: Installing from a local bundle with no internet
Where are registry mirrors set? :: /etc/rancher/k3s/registries.yaml
Default toleration before eviction? :: 300 seconds
Why rings? :: To limit the damage of a bad update
```
