## The failover that lost eleven minutes
module: k8s-databases
level: Advanced
minutes: 8
lesson: k8s-databases/failover-replication-lag-and-connection-pooling
summary: A failover promotes a lagging replica and orders go missing. Recover and prevent it.
intro: The primary failed and a replica was promoted. The order service shows nothing from the last eleven minutes. Customers are calling about missing orders.

### s1
text: What do you do first? Choose the action you would take next.
- Stop writes to the new primary, keep the old primary data volume and assess what is missing => s2 | 2 | Preserve evidence and avoid more divergence. Example: The old volume still holds the missing writes
- Keep taking orders and sort it out later => s2 | 1 | More divergence makes repair harder. Example: Two histories grow apart
- Delete the old primary => end-fail | 0 | You lose the missing data. Example: The eleven minutes are gone for good

### s2
text: How do you recover the missing data? Choose the action you would take next.
- Replay the missing transactions from the old primary or the WAL archive into the new primary after checking conflicts => s3 | 2 | Careful replay restores the data. Example: Orders reappear with correct totals
- Ask customers to reorder => s3 | 1 | You lose trust and revenue. Example: Many customers do not return
- Restore a backup over production => end-fail | 0 | You erase newer good data. Example: Orders after failover disappear

### s3
text: How do you stop a repeat? Choose the action you would take next.
- Use synchronous replication for the orders database, move reports off the failover target and alert on lag => end-win | 2 | Protects committed data and keeps replicas fresh. Example: Lag alerts fire at 30 seconds
- Hope the next failover is cleaner => end-ok | 1 | No change in risk. Example: The same gap returns
- Disable failover => end-fail | 0 | Outages last longer. Example: The next failure takes an hour

### end-win
end: win
text: The missing orders were replayed and replication is now synchronous with lag alerts.
takeaway: Choose sync or async by RPO, watch lag, and keep heavy queries off the failover target.

### end-ok
end: ok
text: The data was recovered but the same risk remains.
takeaway: Change the design too. Review the lesson and try again.

### end-fail
end: fail
text: Data was lost or the two histories diverged further than before.
takeaway: Preserve evidence and avoid divergence. Review the lesson and try again.
