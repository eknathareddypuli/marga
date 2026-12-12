## The workers that flattened the database
module: k8s-autoscaling
level: Intermediate
minutes: 7
lesson: k8s-autoscaling/keda-event-driven-and-scale-to-zero
summary: A queue backlog scales workers to fifty and the database falls over. Stabilize it and make scaling safe.
intro: A partner sent a million messages. KEDA scaled the consumers to fifty pods and the database now refuses connections. Orders are failing.

### s1
text: What is your first move? Choose the action you would take next.
- Cap the ScaledObject maximum at a safe number and let the backlog drain slowly => s2 | 2 | It relieves the database while keeping work moving. Example: Connections recover within a minute and the queue drains
- Delete the queue => s2 | 1 | This destroys orders. Example: Customers lose their purchases
- Add more database connections without limits => end-fail | 0 | You may make the overload worse. Example: The database runs out of memory

### s2
text: How do you find a safe number? Choose the action you would take next.
- Estimate connections per pod, divide the database capacity, and test with a load run => s3 | 2 | Capacity planning from facts. Example: Twelve pods fit with a pooler in front
- Pick a number at random => s3 | 1 | No evidence behind it. Example: The cap is either wasteful or still too high
- Remove the cap again => end-fail | 0 | The same failure returns. Example: The next backlog repeats the outage

### s3
text: How do you stop a repeat? Choose the action you would take next.
- Add a connection pooler, alert on oldest message age and review the cap each quarter => end-win | 2 | Defense in layers with the right alert. Example: The next spike drains within the limit
- Alert only on pod count => end-ok | 1 | It does not show the real impact. Example: A long backlog goes unnoticed
- Tell the partner to send less => end-fail | 0 | It is not under your control. Example: Another burst arrives next month

### end-win
end: win
text: Orders recovered, the cap protects the database and an alert shows backlog age.
takeaway: Cap autoscaling by what the downstream can bear and alert on the age of the oldest message.

### end-ok
end: ok
text: The outage ended but the cap or pooler is still missing.
takeaway: Fix the cause too. Review the lesson and try again.

### end-fail
end: fail
text: The overload continues or data was lost.
takeaway: Protect the database first. Review the lesson and try again.
