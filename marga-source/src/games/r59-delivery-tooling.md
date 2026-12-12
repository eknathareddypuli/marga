## The Kustomization that never became ready
module: delivery-tooling
level: Advanced
minutes: 7
lesson: delivery-tooling/flux-sources-kustomizations-and-helm-releases
summary: Changes to applications have stopped rolling out and one Flux Kustomization reports not ready.
intro: Changes to applications have stopped rolling out and one Flux Kustomization reports not ready.

### s1
text: What do you read first? Choose the best next step.
- The Ready condition and event message on the Kustomization => s2 | 2 | The message names the real error. Example: The check passes.
- The cloud bill => s2 | 1 | A weaker choice that leaves risk. Example: The problem returns later.
- Node CPU graphs => end-fail | 0 | This makes things worse. Example: The outage grows.

### s2
text: The message says no matches for kind. What does it mean? Choose the best next step.
- A CRD that the resource needs is not installed yet => s3 | 2 | Custom resources fail until their CRD exists. Example: The check passes.
- The cluster is full => s3 | 1 | A weaker choice that leaves risk. Example: The problem returns later.
- The Git server is down => end-fail | 0 | This makes things worse. Example: The outage grows.

### s3
text: How do you fix the ordering? Choose the best next step.
- Split infrastructure and apps and use dependsOn with wait => s4 | 2 | Dependencies make apps wait for their prerequisites. Example: The check passes.
- Apply everything by hand each time => s4 | 1 | A weaker choice that leaves risk. Example: The problem returns later.
- Delete the Kustomization => end-fail | 0 | This makes things worse. Example: The outage grows.

### s4
text: How do you avoid surprises from pruning? Choose the best next step.
- Review deletions in pull requests before they merge => end-win | 2 | Prune deletes what disappears from Git, so review matters. Example: The check passes.
- Turn on prune everywhere and hope => end-ok | 1 | A weaker choice that leaves risk. Example: The problem returns later.
- Turn off Git => end-fail | 0 | This makes things worse. Example: The outage grows.

### end-win
end: win
text: The incident was contained, fixed at the cause and a safer process is in place.
takeaway: Find the real signal first, fix the cause and add a guard so it cannot repeat.

### end-ok
end: ok
text: The incident ended but the cause is still open.
takeaway: Review the lesson and add the missing guard.

### end-fail
end: fail
text: The problem grew or healthy systems were harmed.
takeaway: Read the evidence first. Review the lesson and try again.
