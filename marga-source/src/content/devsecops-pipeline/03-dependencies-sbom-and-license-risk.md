---
title: Dependencies, SBOMs and license risk
minutes: 13
summary: Scan third party packages for known vulnerabilities, generate an SBOM at build time, and decide what to fix first using reachability and exploit data.
---

Most of the code you ship was written by someone else. Software composition analysis, or SCA, lists the packages you use, matches them against vulnerability databases and licence rules, and tells you what needs attention.

## What you will learn

- Direct and transitive dependencies
- Scanning source, images and SBOMs
- Prioritising: severity, exploitability and reachability
- Generating and storing an SBOM
- Updating safely with automation

## Direct and transitive

You choose a few direct dependencies, and they pull in hundreds of transitive ones. A vulnerability is usually in a package you never named. Lock files record exact versions, so commit them and scan them. Without a lock file a scan and a build may see different versions.

## Scanning

Scan at three levels. Source scanning reads lock files in the repository and fits the pull request. Image scanning looks inside a built image, including operating system packages, and fits the build. Registry or runtime scanning rechecks stored images, because the database changes daily and an image that was clean last week may not be clean now.

```bash
trivy fs --scanners vuln,license --severity HIGH,CRITICAL --exit-code 1 .
trivy image --severity HIGH,CRITICAL --ignore-unfixed registry.example.com/shop/api:1.4.2
```

## Prioritising

A raw count of findings is not a risk number. Use severity as a start, then ask whether an exploit is known and used, using the Known Exploited Vulnerabilities list and exploit probability scores, whether a fixed version exists, and whether your code actually calls the vulnerable function, which is called reachability. A critical issue in a test only dependency is less urgent than a medium issue in an internet facing path. Record decisions in a VEX statement or an ignore file with a reason and an expiry date.

## Generating an SBOM

A **software bill of materials** lists every component in an artifact with versions and sources. Generate it during the build from the same inputs, so it matches what you ship, and store it next to the artifact. Common formats are SPDX and CycloneDX. When a new vulnerability is announced, you search your stored SBOMs for the package and know within minutes which services are affected.

```bash
syft dir:. -o cyclonedx-json=sbom.cdx.json
grype sbom:sbom.cdx.json --fail-on high
```

## Licences

Each dependency has a licence, and some conflict with how you distribute software. Decide a policy with legal advice: which licences are allowed, which need review, and which are banned. Scan for them in the same step, and keep the result with the SBOM.

## Updating safely

Automation such as Dependabot or Renovate opens pull requests for updates. Group minor updates, run your tests on each, and merge security fixes quickly. Use a cool down for brand new releases when your risk model calls for it, because malicious packages are sometimes published and removed within hours. Pin the base image digest and update it on a schedule.

```diagram
title: Dependencies, SBOMs and license risk
node: l | Lock files | 0 | 1 | Exact versions. | Missing lock file. | store
node: s | SCA scan | 1 | 0 | Matches versions to advisories. | Old database. | security
node: m | SBOM | 1 | 2 | Stored with the artifact. | Not generated. | store
node: t | Triage | 2 | 1 | Severity, exploit, reachability. | Counts only. | process
edge: l | s
edge: l | m
edge: s | t
edge: m | t
```

## Incident: Finding every service that used one library

> **Incident:** A critical library flaw was announced, and nobody knew which services included it.

```console
$ grep -l "log4j-core" sboms/*.cdx.json | wc -l
7
(this is a simulated illustration, not a real incident)
```

The first attempt took days of asking teams. After SBOMs were generated at every build and stored in one bucket, the same question became a search that took minutes, and the owners of the seven affected services were paged by name.

## Common mistakes

- No lock file, so builds drift
- Scanning once at build and never again
- Prioritising by count instead of exploitability
- SBOMs generated from something other than what ships
- Ignore files without reasons or expiry

```quiz
Q: What is a transitive dependency?
+ A package pulled in by one of your dependencies
- A package you wrote :: No.
- A test file :: No.
- A container image :: No.
> Most vulnerabilities are in these.

Q: Why rescan stored images?
+ New vulnerabilities are published every day
- Images change by themselves :: They do not.
- Registries delete layers :: Not the reason.
- Scans expire in a minute :: No.
> The database moves, not the image.

Q: What does an SBOM let you do?
+ Find which artifacts contain a package
- Speed up builds :: No.
- Encrypt images :: No.
- Replace tests :: No.
> It answers who is affected.

Q: What is reachability?
+ Whether your code can call the vulnerable function
- Network distance :: No.
- Download speed :: No.
- Image size :: No.
> It helps order the fixes.
```

```cards
SCA :: Software composition analysis of third party code
Transitive dependency :: A dependency of a dependency
SBOM :: A list of components in an artifact
VEX :: A statement of whether a vulnerability affects a product
Reachability :: Whether vulnerable code is actually called
```
