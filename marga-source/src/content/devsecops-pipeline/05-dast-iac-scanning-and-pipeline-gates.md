---
title: DAST, IaC scanning and pipeline gates
minutes: 13
summary: Test running applications with DAST, scan infrastructure code before it is applied, and design gates that block real risk without blocking every release.
---

SAST and dependency scans look at code and packages. Two more checks complete a pipeline: dynamic testing of a running application, and scanning of the infrastructure definitions that decide how it is exposed. Gates tie all results to a decision.

## What you will learn

- What DAST finds that SAST cannot
- Running a baseline scan safely against staging
- Scanning Terraform, Kubernetes and Dockerfiles
- Designing gates, exceptions and break glass
- Closing the loop with ticket and metric

## DAST

Dynamic application security testing sends requests to a running application and watches the responses. It finds problems that only exist at runtime: missing security headers, cookies without flags, exposed admin paths, injection in real endpoints, and misconfigured TLS. It needs a running target, so use a test or staging environment with test data, never production without agreement. Quick baseline scans are passive and safe, while active scans send attack payloads and can change data.

```bash
docker run --rm -t -v "$PWD:/zap/wrk" ghcr.io/zaproxy/zaproxy:stable zap-baseline.py -t https://staging.example.com -r zap-report.html -I
```

Give the scanner authentication for the parts behind login, since most of the attack surface is there, and keep the scan scoped to hosts you own. Compare against a baseline so a pull request fails only on new findings.

## IaC scanning

Infrastructure files decide what is public, which ports are open and whether data is encrypted. Scan them before they are applied. Checkov, Trivy and KICS read Terraform, CloudFormation, Kubernetes manifests and Dockerfiles and flag risky settings such as a public bucket, a security group open to the world, a container running as root, or a missing resource limit. For rules specific to your company, write them as policy code, as in the policy lessons.

```bash
checkov -d infra/ --framework terraform --compact --quiet
trivy config --severity HIGH,CRITICAL --exit-code 1 deploy/
```

## Designing gates

A gate is a rule that stops a pipeline. Good gates are few, clear and fair. Block on new critical and high findings that have a fix, on secrets, on unsigned artifacts and on forbidden configurations. Warn on the rest and report trends. Say who can override a gate, how, and how long the override lasts. An override with a ticket and an end date is a process, and a disabled scanner is a hole.

## Break glass

During an incident you may need to ship a fix that fails a gate. Provide a documented break glass path: a named approver, a flag in the pipeline that records the reason, an alert to the security team, and a follow up task to fix the finding. Review every use in the monthly meeting. If it is used often, the gate is wrong.

## Close the loop

Send findings to the issue tracker of the owning team, with the severity, the location and the fix. Track age and closure. Report the same few metrics monthly: open findings by severity, time to fix, gate failures and overrides, and coverage of repositories. When a class of problem keeps returning, fix it at the source with a library, a template or a policy.

## Putting it together

A balanced pipeline runs secret and SAST checks in the pull request, dependency and IaC scans on every change, builds a signed and attested image, runs a DAST baseline against staging after deployment, and rescans deployed images on a schedule. Each step has a clear owner and a result that is read.

```diagram
title: DAST, IaC scanning and pipeline gates
node: i | IaC scan | 0 | 0 | Terraform, manifests, Dockerfiles. | Rules too loose. | security
node: s | Staging deploy | 0 | 2 | Test target with test data. | Production used. | service
node: d | DAST baseline | 1 | 2 | Headers, cookies, exposed paths. | Unauthenticated only. | security
node: g | Gate | 1 | 1 | Block new high findings. | No override process. | process
node: t | Tickets and metrics | 2 | 1 | Owner, due date, age. | Nobody reads them. | observe
edge: i | g
edge: s | d
edge: d | g
edge: g | t
```

## Incident: A scan pointed at production

> **Incident:** An active DAST scan against a shared hostname created hundreds of test records in production.

```console
$ dig +short api.example.com
203.0.113.20
$ dig +short api.staging.example.com
203.0.113.20
(this is a simulated illustration, not a real incident)
```

Staging and production shared a load balancer address, and the scan target was a hostname that resolved to both. The team restricted the scanner to a separate staging network, added a scope check that fails if the target resolves to a production address, and moved active scans to a nightly job.

## Common mistakes

- Scanning production with active attacks
- No authentication, so only the login page is tested
- Gates that nobody can override, so people disable them
- Findings that reach no owner
- Rules that fire on every file and are ignored

```quiz
Q: What does DAST need that SAST does not?
+ A running application to send requests to
- Source code only :: SAST needs that.
- A lock file :: No.
- A compiler :: No.
> It tests behavior at runtime.

Q: Which scan is passive and safe for a quick check?
+ A baseline scan
- An active attack scan :: It can change data.
- A load test :: Different purpose.
- A password spray :: No.
> Baseline only observes responses.

Q: What should a break glass path include?
+ An approver, a recorded reason and a follow up task
- A hidden flag :: No.
- Deleting the gate :: No.
- An email only :: Not enough.
> Make exceptions visible.

Q: Why scan IaC before applying it?
+ Risky settings are cheaper to fix before they exist
- It speeds up apply :: Not the reason.
- It replaces review :: No.
- It encrypts state :: No.
> Public buckets and open ports start in code.
```

```cards
DAST :: Testing a running application from the outside
Baseline scan :: A passive scan that observes responses
IaC scanning :: Checking infrastructure code for risky settings
Gate :: A pipeline rule that can stop a release
Break glass :: A documented, audited way to override a gate
```
