---
title: SLSA, provenance and Sigstore in pipelines
minutes: 14
summary: Build artifacts on a hardened pipeline, attach signed provenance and an SBOM, and sign keylessly with Sigstore so consumers can verify who built what.
---

A signature and a provenance record turn "this image came from our registry" into "this image was built from this commit by this workflow, and nobody changed it since". That is what supply chain frameworks ask for.

## What you will learn

- What SLSA asks for at each level
- Provenance and attestations
- Keyless signing with Sigstore in CI
- A pipeline job that builds, signs and attests
- Verifying at the point of use

## SLSA levels

SLSA is a set of levels for build integrity. Level 1 asks that the build produces provenance that says how the artifact was made. Level 2 asks that a hosted build service generates and signs that provenance, so a user cannot forge it. Level 3 adds a hardened build platform where runs are isolated from each other and the signing keys are out of reach of the build steps. Use the levels as a roadmap and pick the next one you can reach.

## Provenance and attestations

**Provenance** records the source repository and commit, the builder, the build steps and the inputs. An **attestation** is a signed statement about an artifact, in a standard envelope, such as its provenance, its SBOM or a test result. Consumers verify the signature and then read the statement, which is much stronger than trusting a tag or a name.

## Sigstore and keyless signing

Sigstore provides signing without long lived private keys. The CI job proves its identity with an OpenID Connect token, a short lived certificate is issued for that identity, the signature is made, and the event is written to a public transparency log. Verifiers check the signature, the certificate's identity and its issuer. There is no key to steal, but the workflow that can sign becomes the thing to protect.

## A pipeline job

This workflow builds an image, then signs it by digest and attaches an SBOM. The job needs the permission to request an identity token and to write to the registry package storage, and nothing more.

```yaml
name: release
on:
  push:
    tags: ["v*"]
permissions:
  contents: read
jobs:
  build:
    runs-on: ubuntu-24.04
    permissions:
      contents: read
      packages: write
      id-token: write
    steps:
      - uses: actions/checkout@v6  # pin to the reviewed commit SHA in your repository
      - name: Build and push
        id: build
        run: |
          docker build -t ghcr.io/example/shop-api:${GITHUB_REF_NAME} .
          docker push ghcr.io/example/shop-api:${GITHUB_REF_NAME}
          echo "digest=$(docker inspect --format='{{index .RepoDigests 0}}' ghcr.io/example/shop-api:${GITHUB_REF_NAME})" >> "$GITHUB_OUTPUT"
      - name: Sign and attest
        run: |
          cosign sign --yes "${{ steps.build.outputs.digest }}"
          syft "${{ steps.build.outputs.digest }}" -o cyclonedx-json=sbom.cdx.json
          cosign attest --yes --type cyclonedx --predicate sbom.cdx.json "${{ steps.build.outputs.digest }}"
```

Sign the digest, never the tag. Pin the third party actions and tools by commit SHA, and run builds for release only from protected branches or tags.

## Verifying

Verification belongs where the artifact is used. In the deploy step and in the cluster admission policy, check that a signature exists for the digest, and that the certificate identity matches your release workflow on the expected branch or tag, and the issuer is the expected one. A loose pattern that accepts any workflow in the organisation lets a test job sign a release.

```bash
cosign verify ghcr.io/example/shop-api@sha256:41be0d20 \
  --certificate-identity-regexp '^https://github.com/example/shop/.github/workflows/release.yml@refs/tags/v' \
  --certificate-oidc-issuer https://token.actions.githubusercontent.com
```

## Hardening the build

Keep build steps reproducible by pinning base images by digest and dependencies by lock file. Do not let pull requests from forks reach secrets or signing. Separate the job that runs untrusted code from the job that signs. Keep logs and attestations for the retention period your auditors need.

```diagram
title: SLSA, provenance and Sigstore in pipelines
node: s | Source commit | 0 | 0 | Reviewed on a protected branch. | Unreviewed push. | process
node: b | Hardened build | 0 | 2 | Isolated, produces provenance. | Shared runner. | service
node: g | Sign and attest | 1 | 1 | Keyless, logged in a transparency log. | Wrong identity allowed. | security
node: v | Verify at deploy | 2 | 1 | Identity, issuer and digest. | Not enforced. | security
edge: s | b
edge: b | g
edge: g | v
```

## Incident: Signed by the wrong workflow

> **Incident:** An image signed by a test workflow was accepted because the identity check matched any workflow in the organisation.

```console
$ cosign verify ghcr.io/example/shop-api@sha256:41be0d20 --certificate-identity-regexp '^https://github.com/example/' --certificate-oidc-issuer https://token.actions.githubusercontent.com | head -c 100
Verification for ghcr.io/example/shop-api@sha256:41be0d20 --
(this is a simulated illustration, not a real incident)
```

The regular expression was too broad. It was tightened to the release workflow on version tags, a protected environment was added for the signing job, and the admission policy now fails any other identity.

## Common mistakes

- Signing tags instead of digests
- Accepting any identity from the right issuer
- Letting untrusted pull request code run in the signing job
- Not storing attestations with the artifact
- Verifying only in CI and never at admission

```quiz
Q: What does SLSA level 2 add over level 1?
+ Provenance generated and signed by a hosted build service
- A bigger server :: No.
- Faster builds :: No.
- Manual approval :: Not the point.
> Users cannot forge it.

Q: What does keyless signing remove?
+ Long lived private keys to store and protect
- The need for identity :: It relies on identity.
- The registry :: Still needed.
- Verification :: Still needed.
> Short lived certificates replace keys.

Q: What must a verifier check?
+ The signer identity and issuer
- The image size :: No.
- The tag name :: No.
- The build time only :: No.
> A valid signature from the wrong signer is a failure.

Q: What is an attestation?
+ A signed statement about an artifact
- A cloud region :: No.
- A password :: No.
- A queue :: No.
> Examples are provenance and an SBOM.
```

```cards
SLSA :: Levels for build integrity and provenance
Provenance :: A record of how an artifact was built
Attestation :: A signed statement about an artifact
Sigstore :: Open signing, transparency log and certificate services
Transparency log :: A public append only record of signing events
```
