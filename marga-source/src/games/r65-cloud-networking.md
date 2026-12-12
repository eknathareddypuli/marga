## The reply that never came
module: cloud-networking
level: Intermediate
minutes: 7
lesson: cloud-networking/routing-peering-and-transit
summary: A new service reaches a database across networks but never gets replies. Find the break.
intro: The new service can open connections to the database in the data network, but each call hangs and times out. Security groups look correct.

### s1
text: What do you check first? Choose the action you would take next.
- Run a reachability analysis and check routes in both directions => s2 | 2 | Simulating the path points at the blocking hop. Example: The tool shows no route back from the data network
- Restart the database => s2 | 1 | It is not the cause. Example: Nothing changes
- Open all ports to everyone => end-fail | 0 | This is unsafe and may not help. Example: A new exposure appears

### s2
text: What is the fix? Choose the action you would take next.
- Add the missing route through the hub in the data network and update the route table in code => s3 | 2 | Fix the cause and keep it in code. Example: Replies flow and the call succeeds
- Add a second peering => s3 | 1 | More complexity without cause. Example: The same route is still missing
- Move the database to the public internet => end-fail | 0 | A serious risk. Example: The database is scanned within minutes

### s3
text: How do you prevent a repeat? Choose the action you would take next.
- Add return route checks and an automated reachability test to the onboarding of every new attachment => end-win | 2 | Make the check part of the process. Example: The next attachment is tested before use
- Tell people to remember => end-ok | 1 | Memory fails. Example: The same mistake appears again
- Stop adding networks => end-fail | 0 | The business needs them. Example: Teams build workarounds

### end-win
end: win
text: The return route was added, the path works and new attachments are tested automatically.
takeaway: Check both directions and automate reachability tests for every new attachment.

### end-ok
end: ok
text: The route was fixed but the process is unchanged.
takeaway: Automate the check too. Review the lesson and try again.

### end-fail
end: fail
text: The fix was unsafe or hid the cause, so the break is still there.
takeaway: Trace the path before opening anything. Review the lesson and try again.
