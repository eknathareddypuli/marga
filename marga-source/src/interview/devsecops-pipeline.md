## What does shifting left mean in practice?
level: junior
It means running security checks earlier, where they are cheapest to fix. Secret scanning at commit, static analysis and dependency scans in the pull request, signing at build and verification at deploy. The author gets feedback in minutes while the change is still fresh in mind.

## A secret was committed to a repository. What do you do?
level: mid
Revoke or rotate the credential first, since it must be assumed copied. Then check the provider logs for use, remove it from code and use a secret manager, and add a push protection rule or hook. Rewriting history is optional and never replaces rotation.

## How do you prioritise hundreds of dependency findings?
level: mid
By exploitability and exposure, not count. I look at severity, whether a fix exists, whether the issue is on the known exploited list, and whether our code can reach the vulnerable function. I keep an SBOM so I can find affected services quickly and record decisions with an expiry.

## What does keyless signing with Sigstore give you?
level: senior
No long lived private key to store or leak. The CI job proves its identity with an OIDC token, receives a short lived certificate and signs, and the event is recorded in a transparency log. Verifiers check the signer identity and issuer, so I must restrict which workflows can sign.

## How do you design pipeline gates that teams accept?
level: senior
Few, clear and fair. Block new critical and high findings with fixes, secrets and unsigned artifacts, warn on the rest, baseline the existing backlog, and provide a recorded break glass path with an approver and an expiry. I review overrides monthly and fix gates that are bypassed often.
