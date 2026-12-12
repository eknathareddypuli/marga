## The drill that failed
module: k8s-dr
level: Intermediate
minutes: 7
lesson: k8s-dr/restore-drills-and-regional-failover
summary: A restore drill fails because a key is missing. Fix the gap and prove recovery.
intro: Your quarterly drill restores production backups into the recovery region. The database restore stops with a message that the encryption key was not found.

### s1
text: What do you do first? Choose the action you would take next.
- Treat it as a successful drill, record the failure and the evidence, and stop the clock => s2 | 2 | The drill did its job by finding a gap. Example: The report lists the missing key and the elapsed time
- Copy the production key by hand into the recovery region right now => s2 | 1 | It hides the gap and breaks key handling rules. Example: Nobody records how the key moved
- Skip the drill this quarter => end-fail | 0 | You keep the gap. Example: A real disaster would fail the same way

### s2
text: How do you fix it properly? Choose the action you would take next.
- Use a multi region key managed as code and add key replication to the checklist => s3 | 2 | Fix at the source and make it repeatable. Example: The next drill finds the key present
- Document that the key is missing => s3 | 1 | Documentation does not fix it. Example: The same error appears next time
- Store the key in the backup bucket => end-fail | 0 | This defeats the encryption. Example: Anyone with bucket access can read data

### s3
text: How do you prove it? Choose the action you would take next.
- Repeat the drill, compare time and data age with RTO and RPO, and update the plan => end-win | 2 | Evidence closes the loop. Example: The second drill passes within the RTO
- Assume it works now => end-ok | 1 | Untested fixes fail. Example: A second gap remains hidden
- Run a drill only after a disaster => end-fail | 0 | Too late. Example: The first real test happens during an outage

### end-win
end: win
text: The drill found the gap, the key is replicated and a repeat drill met the objectives.
takeaway: Treat drill failures as findings, fix them in code and repeat the drill.

### end-ok
end: ok
text: The drill was reported but not repeated.
takeaway: Prove the fix with a second drill. Review the lesson and try again.

### end-fail
end: fail
text: The gap stayed hidden, so a real disaster would hit it.
takeaway: Never skip or hide drill findings. Review the lesson and try again.
