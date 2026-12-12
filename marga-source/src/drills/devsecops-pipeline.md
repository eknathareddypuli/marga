## A scanner that read the secrets
level: senior
A security scan step in CI used a moving version tag and a malicious release exposed the job tokens.

```text
$ grep -n "uses:" .github/workflows/scan.yml
12:      - uses: example-org/scanner-action@v1
```
? What is the right response?
+ Pin the action to a reviewed commit SHA, reduce job permissions and rotate every reachable token at once
- Rotate one token at a time over a week
- Switch to a different tag
why: Pinning stops tag rewrites and rotating together leaves no live token.

## The key removed from Git but never revoked
level: mid
A cloud key was deleted from the repository the same day and used by a stranger three weeks later.

```text
$ aws iam list-access-keys --user-name ci-deploy --query 'AccessKeyMetadata[].[AccessKeyId,Status,CreateDate]' --output text
AKIAEXAMPLEKEYID0001   Active   2026-02-02T09:14:00+00:00
```
? What was missing?
+ Revoking the key at the provider and checking its logs
- Deleting more commits
- Renaming the file
why: A leaked credential must stop working, whatever happens to the repository.

## Finding every service that used one library
level: mid
A critical library flaw was announced and nobody knew which services included it.

```text
$ grep -l "log4j-core" sboms/*.cdx.json | wc -l
7
```
? What would have made this a quick search?
+ SBOMs generated at every build and stored in one place
- A bigger scanner
- An email to all teams
why: A stored SBOM turns who is affected into a search.

## Signed by the wrong workflow
level: senior
An image signed by a test workflow was accepted because the identity check matched any workflow.

```text
$ cosign verify ghcr.io/example/shop-api@sha256:41be0d20 --certificate-identity-regexp '^https://github.com/example/' --certificate-oidc-issuer https://token.actions.githubusercontent.com | head -c 100
Verification for ghcr.io/example/shop-api@sha256:41be0d20 --
```
? How do you tighten verification?
+ Match the release workflow on version tags and the expected issuer exactly
- Accept any signature from the organisation
- Skip verification in the cluster
why: Identity checks decide who may vouch for a release.

## A scan pointed at production
level: mid
An active DAST scan against a hostname that resolved to production created test records.

```text
$ dig +short api.example.com
203.0.113.20
$ dig +short api.staging.example.com
203.0.113.20
```
? What control prevents this?
+ A scope check that fails if the target resolves to a production address
- Run active scans on Fridays
- Scan without authentication
why: Scanners must be restricted to the systems meant for testing.
