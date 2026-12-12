---
title: DevSecOps pipeline
summary: Which check belongs at which stage, scanner commands, signing steps and gate design.
module: devsecops-pipeline
---

## Checks by stage

| Stage | Checks |
|-------|--------|
| Commit | Pre commit secret scan, lint |
| Pull request | SAST, dependency scan, secret scan, IaC scan, review |
| Build | SBOM, signing, provenance |
| Deploy | Verify signature, admission policy |
| Runtime | DAST on staging, rescans, monitoring |

## Commands

| Job | Command |
|-----|---------|
| SAST | `semgrep scan --config p/ci --error` |
| Filesystem scan | `trivy fs --severity HIGH,CRITICAL --exit-code 1 .` |
| Image scan | `trivy image IMAGE` |
| SBOM | `syft dir:. -o cyclonedx-json=sbom.cdx.json` |
| Sign | `cosign sign --yes IMAGE@sha256:DIGEST` |
| IaC scan | `checkov -d infra/` |

## Pipeline hardening

| Rule | Reason |
|------|--------|
| Pin actions to a full commit SHA | Tags can be moved |
| Least privilege token per job | Limits what a bad step can read |
| Short lived identity tokens | No stored cloud keys |
| No secrets for fork pull requests | Untrusted code runs there |

## Leaked secret response

| Order | Action |
|-------|--------|
| 1 | Revoke or rotate the credential |
| 2 | Check provider logs for use |
| 3 | Remove it from code and use a secret manager |
| 4 | Add a detector or hook |

## Handy commands

```bash
cosign verify IMAGE --certificate-identity ID --certificate-oidc-issuer URL
```

```bash
grype sbom:sbom.cdx.json --fail-on high
```

```bash
conftest test deploy/
```

## Pipeline warnings

> **Warning:** Pin third party actions and images to a full commit SHA or digest. A moving tag can run attacker code with your secrets.

> **Warning:** A leaked secret must be revoked, not only removed from Git. Assume it was copied.

> **Warning:** Do not run active DAST scans against production or against targets you do not own.

> **Warning:** Give every job the smallest token it needs. A broad default token turns one bad step into a full breach.

## More commands

```bash
syft IMAGE -o spdx-json=sbom.spdx.json
```

```bash
cosign verify-attestation IMAGE --type slsaprovenance
```

```bash
trivy config .
```
