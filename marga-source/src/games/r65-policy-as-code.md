## The policy that blocked the hotfix
module: policy-as-code
level: Intermediate
minutes: 7
lesson: policy-as-code/rolling-out-testing-and-measuring-policy
summary: A new admission rule rejects an urgent fix. Unblock the release and make the policy safer.
intro: It is late and a hotfix is rejected by a rule that went to enforce yesterday. The message says only policy violation. You need to ship, and keep the rule.

### s1
text: What do you do first? Choose the action you would take next.
- Read the denial, add the missing label to the fix and apply it, then log the gap => s2 | 2 | Fixing the input keeps the rule working and gives you evidence. Example: The hotfix deploys and a ticket records the unclear message
- Disable the policy engine => s2 | 1 | This removes every rule at once. Example: Unlabeled workloads start appearing in production
- Wait until morning => end-fail | 0 | The outage continues and nothing is learned. Example: Customers stay affected overnight

### s2
text: How do you stop this happening again? Choose the action you would take next.
- Move the rule back to audit, improve the message, and add a documented break glass path with an expiry => s3 | 2 | A staged rollout with a clear message and a recorded exception path. Example: The next rule goes through audit and warn first
- Keep enforce and tell people to be careful => s3 | 1 | Nothing about the process changes. Example: The same surprise returns with the next rule
- Remove all rules => end-fail | 0 | You lose the protection you wanted. Example: A privileged pod is admitted a week later

### s3
text: How will you know the policy works? Choose the action you would take next.
- Track violations, repeats and active exceptions each month and fix confusing rules => end-win | 2 | Metrics show whether rules help or just annoy. Example: Repeat blocks fall after the message is rewritten
- Count how many rules exist => end-ok | 1 | More rules is not better. Example: Fifty rules and nobody understands them
- Never review it => end-fail | 0 | Rules rot without review. Example: Old exceptions pile up

### end-win
end: win
text: The hotfix shipped, the rule stayed, and the rollout now has audit, clear messages and expiring exceptions.
takeaway: Stage every rule, write messages that say what to change, and keep exceptions visible and short lived.

### end-ok
end: ok
text: The hotfix shipped but the policy process is unchanged.
takeaway: Fix the process too. Review the lesson and try again.

### end-fail
end: fail
text: The policy was bypassed or the problem ignored, so the next surprise is waiting.
takeaway: Never remove protection to ship once. Review the lesson and try again.
