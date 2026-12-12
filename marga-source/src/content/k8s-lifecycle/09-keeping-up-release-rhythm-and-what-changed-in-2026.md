---
title: Keeping up: the release rhythm and what changed in 2026
minutes: 12
summary: Learn the Kubernetes release rhythm, how to track support dates, and the 2026 changes that outdate older tutorials, from ingress-nginx to Helm 4.
---

Cloud native tools change quickly, and a tutorial that was right two years ago can now lead you wrong. This lesson gives you a routine for staying current, and a short list of 2026 changes worth knowing. Check the dates against the official pages, because this list ages too.

## What you will learn

- The three releases a year rhythm and how long each one is supported
- Where to find end of support dates
- Retirements and changes that outdate older guides
- A fifteen minute monthly routine
- Pinning versions so surprises arrive on your schedule

## The rhythm

Kubernetes ships about three minor versions a year. Each minor version receives patch releases for roughly fourteen months, then reaches end of life. Running a version past that date means no security fixes. The official **releases page** lists every supported minor and its end of life date, and it is the only source you should trust for that.

## What changed recently

These are changes that make older tutorials misleading. Verify each one on the project page before acting, since details move.

- **ingress-nginx was retired in March 2026.** New clusters should use a maintained controller or the Gateway API. Existing clusters should plan a migration.
- **Helm 4 shipped in November 2025.** It applies new releases with server side apply and has a new plugin system. Helm 3 moves to security fixes only, so plan the move.
- **Dynamic Resource Allocation went GA in Kubernetes 1.34.** GPUs and other devices can be requested by properties through resource claims.
- **Free Bitnami charts and images stopped being published in 2025.** Tutorials that install Bitnami charts need a different source.
- **The CKA and CKS exams changed their competencies.** The CKA added Helm, Kustomize, custom resources and the Gateway API. Check the handbook for the exam version before you book. Since June 2026 the CARE renewal rules also let a CKS pass extend or reinstate the CKA.
- **Kubernetes 1.37 (August 2026) deprecated more networking and node pieces.** The kube-dns server program is deprecated, so move to CoreDNS before 1.40. kube-proxy IPVS mode is deprecated in favour of nftables, and cgroup v1 support is deprecated. Check each against your clusters before the upgrade.
- **Promtail reached end of life in March 2026.** Grafana Alloy replaces it and the old Grafana Agent, so tutorials that install Promtail need a different collector.
- **Docker Engine 29 stores images in the containerd image store on new installs.** Disk paths and some tooling differ from older tutorials.
- **MCP revision 2026-07-28 removed the initialize handshake and protocol sessions.** HTTP plus SSE, roots, sampling and logging are deprecated. Older MCP tutorials describe the stateful design.
- **The Trivy scanner and its GitHub Action were compromised in March 2026.** Moved version tags ran attacker code, so pin third-party actions to a full commit SHA.
- **GitHub Actions dropped Node 20 and moved `ubuntu-latest` to Ubuntu 26.04.** Use current action versions such as `actions/checkout@v6` and pin the runner image for anything important.
- **Go 1.27 shipped on 19 August 2026.** It adds generic methods and a new JSON v2 implementation. Go supports only the two newest releases, so Go 1.25 reached end of life the same day. Examples here use `golang:1.27`.
- **PostgreSQL 19 was released on 19 November 2026.** It adds `REPACK (CONCURRENTLY)` so a table can be rewritten while it is in use. PostgreSQL 17 is still supported, so many examples keep it. Check the support table before you pick a major version for something new.
- **Python 3.15 was released on 9 October 2026, and Python 3.10 reached end of life.** Python 3.12 and later are still supported. Pick a version from the supported list, not from an old tutorial.
- **Kubernetes 1.38 is scheduled for 16 December 2026.** The release notes list removed kubectl settings and removed feature gates, so grep your scripts and kuberc files before you upgrade. Kubernetes 1.35 enters maintenance mode at the end of December 2026, so plan the next upgrade now. Confirm the dates on the release page.
- **Cilium 1.20 arrived in September 2026.** It adds datapath plugins in beta and moves to a newer Gateway API. Read the upgrade guide before you move from 1.19.
- **Certificates from a compromised issuer were distrusted in 2026.** Some vendors, GitLab among them, rebuilt their images on Go 1.26.10 or 1.27.3 and removed the affected eMudhra roots from the trust store. The lesson for you: know which base image and Go version each service ships, so an urgent rebuild is a one day job and not a one week search.
- **Node.js changed its release schedule.** Check the release page for which lines are in long-term support before you choose a base image.

## A fifteen minute monthly routine

1. Open the releases page and note which minors are supported and when yours ends.
2. Read the release notes of your next minor for deprecations and removed APIs.
3. Scan the blogs of the five projects you depend on most for retirement notices.
4. Run an API deprecation check against your cluster, for example with the tools your team already uses.
5. Write the findings in one place and put dates on the follow up work.

## Pin and schedule

Pin chart, image and tool versions so a change arrives when you choose. Use an update tool that opens pull requests on a schedule, and read the notes before merging.

```bash
kubectl version
kubectl get --raw /metrics | grep apiserver_requested_deprecated_apis
helm version --short
```

```diagram
title: A monthly freshness loop
node: dates | Support dates | 0 | 1 | Releases page. | Missed date means no fixes. | service
node: notes | Release notes | 1 | 1 | Deprecations and removals. | Skipped notes mean surprises. | process
node: blogs | Project blogs | 2 | 1 | Retirements. | Unwatched means late news. | service
node: plan | Dated plan | 3 | 1 | Owners and dates. | No dates means no action. | store
edge: dates | notes
edge: notes | blogs
edge: blogs | plan
```

## Incident: Installing a retired controller

> **Incident:** A team installed a retired controller from an old tutorial.

```console
$ helm list -A | grep ingress
ingress-nginx   ingress-nginx   deployed   ingress-nginx-4.11.0
$ kubectl version | grep Server
Server Version: v1.35.0
```

The tutorial was two years old and still ranked first in search. The team copied its install steps, and only a later security review noticed that the controller had been retired, which meant a migration under time pressure instead of a planned one. This is a simulated illustration, not a real incident.

## Common mistakes

- Trusting a tutorial without checking its date
- Running a Kubernetes version past its end of life
- Merging automatic update pull requests without reading the notes
- Relying on one source for retirement news

```quiz
Q: Where should you check whether a Kubernetes minor version is still supported?
+ The official releases page
- A tutorial from two years ago :: No.
- A forum post :: No.
- The node's uptime :: No.
> The releases page lists each minor and its end of life date.

Q: Roughly how long does a Kubernetes minor version get patch releases?
+ About fourteen months
- One week :: No.
- Ten years :: No.
- Until the next kubectl release :: No.
> After that period the version has no security fixes.

Q: What is a good response to a retired project in your cluster?
+ Plan a migration with dates and owners
- Ignore it until it breaks :: No.
- Delete the cluster :: No.
- Pin it to latest :: No.
> A dated plan turns a notice into work that gets done.

Q: Why pin chart and image versions?
+ So changes arrive when you choose them
- To stop all updates forever :: No.
- To make images smaller :: No.
- To avoid using Helm :: No.
> Pinning lets you read the notes before a change reaches production.
```

```cards
End of life :: The date after which a version gets no fixes
Deprecation :: A notice that a feature will be removed later
Pinning :: Fixing a version so it changes only when you choose
Support window :: The months a minor version receives patch releases
```
