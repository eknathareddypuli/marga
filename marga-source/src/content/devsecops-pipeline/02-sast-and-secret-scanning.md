---
title: SAST and secret scanning
minutes: 13
summary: Find insecure code with static analysis and catch leaked credentials with pre commit and pull request scanning, then act on leaks fast.
---

Static application security testing, or SAST, reads source code without running it and looks for patterns that lead to bugs such as injection. Secret scanning looks for credentials that should never be in a repository. Both are cheap to add and give early feedback.

## What you will learn

- What SAST finds and what it misses
- Running Semgrep with rules you can read
- Reducing false positives
- Secret scanning at commit, pull request and history level
- What to do the moment a secret leaks

## What SAST finds

SAST finds code patterns: string built SQL queries, use of weak hashing, unsafe deserialization, shell commands built from input, missing output encoding and hard coded credentials. It sees every code path, including ones tests never reach. It cannot see runtime configuration, business logic flaws or problems that depend on deployment. Treat it as a way to remove a class of easy bugs, not as proof of safety.

## Running Semgrep

Semgrep matches code patterns written in a syntax close to the language itself, so rules are easy to read and write. Run a ruleset in CI and fail on new high confidence findings.

```bash
semgrep scan --config p/ci --error --baseline-commit origin/main
```

A custom rule teaches your own lesson once, such as forbidding a deprecated internal function.

```yaml
rules:
  - id: no-shell-true
    languages: [python]
    severity: ERROR
    message: "subprocess with shell=True and a variable is a command injection risk. Pass a list of arguments."
    patterns:
      - pattern: subprocess.run($CMD, ..., shell=True, ...)
      - pattern-not: subprocess.run("...", ..., shell=True, ...)
```

## Fewer false positives

Every false positive costs trust. Start with a small ruleset of high confidence rules, scan only the changed lines in pull requests with a baseline, allow an inline comment to suppress a finding with a reason, and review suppressions regularly. Tune rules to your frameworks, since a rule written for one web library will misfire on another.

## Secret scanning

Credentials in code are one of the most common causes of breaches. Scan in three places. At **commit** time, a pre commit hook catches the mistake before it leaves the laptop. At **pull request** time, a CI check or the platform's push protection blocks the push. For **history**, scan the whole repository and all branches periodically, because old commits stay readable forever. Tools differ in detectors, so use more than one in sensitive projects, and add the platform's native scanning where it exists.

```bash
pip install pre-commit
printf 'repos:\n  - repo: local\n    hooks:\n      - id: secret-scan\n        name: secret scan\n        entry: trufflehog filesystem --fail --no-update\n        language: system\n        pass_filenames: false\n' > .pre-commit-config.yaml
pre-commit install
```

## When a secret leaks

Assume it was copied. First **revoke or rotate** the credential at the provider, which is the fix that matters. Second, check the provider's logs for use of the key between the leak and the revocation. Third, remove it from the current code and use a secret manager. Rewriting history is optional and never replaces rotation. Write down the timeline, and add a detector or a hook so the same kind of leak is caught next time.

## Prevent the next one

Give developers an easy way to get secrets at runtime: environment injection from a secret manager, workload identity, or short lived tokens. If the safe path is hard, people will paste keys into code. Keep example files with obvious fake values, and add them to an allow list so scanners stay quiet.

```diagram
title: SAST and secret scanning
node: h | Pre commit hook | 0 | 0 | Blocks obvious secrets. | Skipped with no verify. | process
node: p | Pull request scan | 0 | 2 | SAST and secret check. | Noisy results. | security
node: s | History scan | 1 | 1 | Whole repository on a schedule. | Old keys unrevoked. | observe
node: r | Rotation | 2 | 1 | Revoke first, then clean up. | Only history rewritten. | security
edge: h | p
edge: p | s
edge: s | r
```

## Incident: The key removed from Git but never revoked

> **Incident:** A cloud key was deleted from the repository the same day, and was used by a stranger three weeks later.

```console
$ aws iam list-access-keys --user-name ci-deploy --query 'AccessKeyMetadata[].[AccessKeyId,Status,CreateDate]' --output text
AKIAEXAMPLEKEYID0001   Active   2026-02-02T09:14:00+00:00
(this is a simulated illustration, not a real incident)
```

The team removed the file and force pushed, but the key was still active and the old commit had been mirrored. The key was revoked, logs were reviewed for misuse, the pipeline moved to short lived identity tokens, and a push protection rule was turned on for every repository.

## Common mistakes

- Cleaning history but not revoking the secret
- Running only a nightly scan
- Rules so noisy that people disable them
- No baseline, so old findings block every pull request
- Secrets hard to obtain safely, so people paste them

```quiz
Q: What can SAST not find well?
+ Problems that depend on runtime configuration
- SQL string building :: It finds this.
- Weak hash use :: It finds this.
- Hard coded keys :: It can find these.
> It reads code, not deployments.

Q: What is the first response to a leaked key?
+ Revoke or rotate it
- Rewrite Git history :: Not enough.
- Ignore it :: No.
- Rename the file :: No.
> The credential must stop working.

Q: Why scan the whole history of a repository?
+ Old commits remain readable
- It is faster :: Not the reason.
- Tags are encrypted :: No.
- Branches are private :: No.
> A deleted file still exists in older commits.

Q: How do you cut false positives?
+ Start with high confidence rules and use a baseline
- Disable the scanner :: No.
- Ignore all findings :: No.
- Scan only once :: No.
> Trust is the scarce resource.
```

```cards
SAST :: Analysis of source code without running it
Semgrep :: Pattern based code scanner with readable rules
Push protection :: Blocking a push that contains a secret
Rotation :: Replacing a credential with a new one
False positive :: A finding that is not a real problem
```
