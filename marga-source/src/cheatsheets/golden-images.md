---
title: Golden OS images
summary: Image pipeline stages, a Packer skeleton, hardening checks, test and signing commands, and a rollout and rollback order.
module: golden-images
---

## Pipeline stages
| Stage | Evidence it produces |
|---|---|
| Build | Image ID, commit, pinned inputs |
| Harden | Benchmark report with exceptions |
| Test | Configuration and smoke test results |
| Scan | Vulnerability report and SBOM |
| Sign | Signature and provenance |
| Promote | Tag change with approval record |
| Roll out | Wave results and health checks |

## Build and check
```bash
packer init .
packer validate .
packer build -var "version=2026.12.1" .
```

## SBOM, scan and sign
```bash
syft packages dir:/mnt/image-root -o cyclonedx-json > sbom.json
trivy image --severity HIGH,CRITICAL registry.example.net/web-base:2026.12.1
cosign sign registry.example.net/web-base:2026.12.1
cosign verify registry.example.net/web-base:2026.12.1
```

## Look for drift
```bash
cat /etc/image-release
aide --check
oscap xccdf eval --profile cis_server_l1 results.xml
```

## Rollout order
- Canary host first, then 5, 20 and 50 percent
- One failure domain at a time, drain before replace
- Stop rule written before the first wave
- Keep the previous image until the change window ends


## Check a host against the image
```bash
cat /etc/image-release
sha256sum /etc/ssh/sshd_config
rpm -qa | sort | sha256sum
```

## Roll back to the last stable image
```bash
image-ctl list --channel stable
image-ctl pin web-base 2026.11.2
image-ctl replace --wave 1 --max-unavailable 5
```

## Find unpinned inputs
```bash
grep -rn "FROM .*:latest" build/
grep -rn "image *= *\"[^@]*\"" build/
```

## Cautions

> **Warning:** A tag such as latest changes without notice. Pin base images by digest.

> **Danger:** Do not promote an image whose smoke test was skipped. A passing build does not prove the application starts.

> **Caution:** Patching a single host by hand creates drift. Change the image and replace the host.

> **Warning:** Do not bake secrets or private keys into an image. Anyone who can read the image can read them.
