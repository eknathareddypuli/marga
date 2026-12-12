## The scanner that stole the tokens
module: devsecops-pipeline
level: Advanced
minutes: 8
lesson: devsecops-pipeline/shift-left-and-the-pipeline-threat-map
summary: A security action in your pipeline is reported as compromised. Contain it and harden the pipeline.
intro: A vendor advisory says the version tag of a scanner action was moved to malicious code. Your workflows reference that tag and run with deploy credentials.

### s1
text: What do you do first? Choose the action you would take next.
- List the runs that used the tag, stop new ones and gather the secrets those jobs could read => s2 | 2 | Scope the exposure before changing anything. Example: You have a list of runs and of reachable credentials
- Delete the workflows => s2 | 1 | You lose the evidence and block releases. Example: Nobody knows which runs were exposed
- Wait for more news => end-fail | 0 | Time is on the attacker's side. Example: Tokens stay valid while you wait

### s2
text: How do you handle the credentials? Choose the action you would take next.
- Rotate every reachable credential at the same moment and review provider logs => s3 | 2 | A staggered rotation leaves a working token. Example: No old token authenticates afterwards
- Rotate one a day => s3 | 1 | The attacker keeps a working token. Example: The last token is used on day three
- Leave them, the repository is private => end-fail | 0 | Private does not mean safe. Example: The token is used from another country

### s3
text: How do you prevent a repeat? Choose the action you would take next.
- Pin third party actions to full commit SHAs, reduce job permissions and fail workflows with unpinned references => end-win | 2 | Immutable references and least privilege remove the entry point. Example: A policy check flags the next unpinned action
- Use latest instead of a version => end-ok | 1 | Moving references are the risk. Example: The same attack works again
- Disable security scanning => end-fail | 0 | You lose real protection. Example: A vulnerable library ships

### end-win
end: win
text: The exposure was scoped, all credentials were rotated together and the pipeline now pins and restricts its tools.
takeaway: Scope, rotate everything at once, and pin third party code by commit SHA.

### end-ok
end: ok
text: You contained the incident but the pipeline can still be hit the same way.
takeaway: Harden the pipeline too. Review the lesson and try again.

### end-fail
end: fail
text: Credentials stayed live or evidence was lost.
takeaway: Scope first and rotate together. Review the lesson and try again.
