## Cloudflare BYOIP prefix withdrawal
company: Cloudflare
year: 2026
area: Networking and automation
modules: networking, sre, reliability-practice, delivery-tooling, cilium-ebpf, troubleshooting-scenarios
source: Cloudflare post-mortem | https://blog.cloudflare.com/cloudflare-outage-february-20-2026/
what: On 20 February 2026 about 1,100 of Cloudflare's 4,306 Bring Your Own IP prefixes, roughly 25 percent, were withdrawn from the internet between 17:56 and 18:46 UTC, and full recovery took until about 23:03 UTC.
cause: A new cleanup sub-task was added to automate removing prefixes. It called an internal API with a pending delete parameter that had no value. The server treated the empty value as not set, fell through to its default path and returned every BYOIP prefix, so the task began deleting all of them and their service bindings. Test data and mock data did not reproduce production, and tests did not cover the task runner acting without explicit input.
fix: Engineers stopped the sub-task and disabled its regular run. Customers could re-advertise some prefixes from the dashboard, while others needed their service bindings restored through a global configuration rollout. Cloudflare listed API schema standardisation, snapshots of applied state deployed through health mediated rollouts, a circuit breaker for changes that happen too fast or too broadly, and more controlled configuration rollouts.
lesson: Automation must fail safe: an empty input must never mean everything, destructive jobs need a circuit breaker and a dry run, and tests must cover the machine acting without a human choosing the input.

## GitHub repair job removes pull requests from search
company: GitHub
year: 2026
area: Data and operations
modules: sre, observability, obs-deep, reliability-practice, delivery-tooling, databases
source: GitHub status incident report | https://www.githubstatus.com/incidents/x69zbgdyfzg0
what: From 28 April to 1 May 2026 pull requests were missing from search results across global and repository pull request pages, so users saw incomplete lists, although the underlying data was intact.
cause: A repair job meant for a single repository was run by hand without the required safety flags, and the search document repair framework allowed that scoped reconciliation to run more widely. Because only search index completeness was affected and the service kept responding, existing monitoring did not catch it, and the problem was found about ten minutes after customer reports.
fix: GitHub restored visibility for the most affected users first, started a snapshot restore and reindex to repopulate the missing documents in Elasticsearch, repaired the affected records and showed a degradation notice on pull request pages while recovery ran.
lesson: Monitor that data is complete, not only that the service answers, and make destructive maintenance jobs refuse to run without their safety flags.

## OpenAI GPT-5.2 fleet capacity shortfall
company: OpenAI
year: 2026
area: AI serving
modules: ai-serving-k8s, gpu-serving, mlops, aiops, sre, ai-infra
source: OpenAI incident write-up | https://status.openai.com/incidents/01KH472QRYMZASAAXB8CE74QBY/write-up
what: On 10 February 2026 between 8:03 and 9:48 AM PST paid ChatGPT plans saw elevated error rates because one fleet serving a GPT-5.2 model had less capacity than expected.
cause: Capacity had not fully recovered after an earlier engine reallocation, so the system was running with less headroom than planned. Some capacity that had been moved to the fleet turned out to be incompatible with the model it had to serve.
fix: Engineers reallocated compatible serving capacity to the affected fleet, provisioned additional serving engines and removed the incompatible capacity once it was identified.
lesson: Treat capacity moves between model fleets as changes with checks: verify that moved engines are compatible and that headroom is restored before the next peak.

## Lucidworks hosted LLM outage from a Kubernetes patch upgrade
company: Lucidworks
year: 2026
area: AI serving and Kubernetes
modules: ai-serving-k8s, k8s-lifecycle, k8s-ops, kubernetes, sre, mlops
source: Lucidworks incident report | https://status.lucidworks.com/incidents/160cww6nznwy
what: On 28 May 2026 between 16:18 and 17:53 UTC hosted language models were unavailable in one region for about an hour and a half.
cause: A routine Kubernetes patch upgrade cycled the node pools so quickly that head and worker nodes of the serving cluster restarted at the same time. A Ray cluster can normally survive a head restart because workers keep serving, but here pods were evicted before any had finished starting on replacement nodes, which caused a complete outage.
fix: Service returned after new nodes launched and the required images were pulled. The company promised a full root cause analysis in the days that followed.
lesson: Upgrade node pools one at a time with disruption budgets and readiness gates, and remember that a model server may need minutes of image pull and warm up before it can take traffic.

## Nebius us-central1 cooling failure
company: Nebius
year: 2026
area: Cloud infrastructure
modules: sre, cloud, gpu-serving, ai-serving-k8s, baremetal, reliability-practice
source: Nebius post-mortem | https://nebius.com/blog/posts/incident-post-mortem-analysis-us-central1-service-disruption-on-august-19
what: On 19 August 2026 a storm related event at a data centre disabled cooling and caused outages in the us-central1 region. Most services returned that evening (UTC) and the incident was fully mitigated by the morning of 20 August.
cause: The cooling infrastructure at the facility was disabled, so equipment had to be shut down. Managed Kubernetes clusters and virtual machines with their disk attachments formed the longest part of the recovery. Inference capacity outside the region kept serving existing traffic but depended on the affected region for deployment and scaling, so new endpoints and autoscaling were degraded.
fix: Services were restored in stages, with reserved GPU capacity confirmed restored on 20 August at 08:38 and individual node repairs continuing afterwards.
lesson: Physical failures reach software: map which control plane functions still live in one region, and keep deployment and scaling paths available when a site is lost.

## Microsoft 365 gateway outage
company: Microsoft
year: 2026
area: Cloud services
modules: sre, reliability-practice, cloud, observability, troubleshooting-scenarios
source: 2026 Microsoft outage overview | https://en.wikipedia.org/wiki/2026_Microsoft_outage
what: From 12 to 14 November 2026 Microsoft 365 services including Outlook, Teams and Copilot were disrupted worldwide, and the main outage lasted close to a day.
cause: As reported from Microsoft's post incident report, a defect from a July 2026 update to the networking gateway servers sat unnoticed for months. When capacity was reduced and traffic rose, including a failover of a large service, the defect made gateway servers unresponsive under load, and the safety systems around them made the situation worse. Microsoft stated that it was not a cyberattack and not caused by AI tooling.
fix: Microsoft restored capacity and published a preliminary report on the contributing factors. Check the primary report for remediation details, because this summary relies on press coverage of it.
lesson: A defect can wait for months for the right load, so test failover and reduced capacity on purpose, and check that safety systems do not amplify load when capacity is lost.

## Trivy scanner and its GitHub Actions compromised
company: Aqua Security (Trivy)
year: 2026
area: Software supply chain and CI
modules: security, cicd, k8s-supply-chain, delivery-tooling, secrets-pki, devsecops-pipeline
source: Aqua Security advisory | https://www.aquasec.com/blog/trivy-supply-chain-attack-what-you-need-to-know/
what: On 19 March 2026 an attacker published a malicious Trivy v0.69.4 and force-pushed 76 of the 77 version tags of the aquasecurity/trivy-action GitHub Action, plus all tags of setup-trivy, to commits that stole credentials from CI jobs. Two malicious Docker Hub image tags followed on 22 March.
cause: Credentials taken in an earlier incident on 1 March were rotated, but not all at once, so the attacker kept a working token. Pipelines that referenced the action by a version tag, which can be moved, ran the attacker's code with the job's secrets.
fix: Aqua removed the malicious artifacts within hours, published safe versions and indicators of compromise, and rotated credentials again. Teams that pinned the action to a full commit SHA were not affected, and the one release protected by GitHub immutable releases stayed clean. Affected users had to rotate every secret their jobs could read.
lesson: A version tag is a label that can be moved, so pin third-party actions to a full commit SHA, give scanners and other CI tools the least access they need, and when you rotate credentials after an incident, revoke them all at the same moment.
