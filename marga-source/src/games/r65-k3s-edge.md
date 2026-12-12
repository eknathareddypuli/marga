## The edge site that went silent
module: k3s-edge
level: Intermediate
minutes: 7
lesson: k3s-edge/unreliable-links-and-fleet-management
summary: A remote K3s site stops reporting. Decide what to check and how to prevent a repeat.
intro: A shop site has not sent a heartbeat for six hours. The link is up now, but pods there are restarting. You must restore service and make the design safer.

### s1
text: The site is reachable again but pods keep restarting. What do you check first?
- Look at node status and recent events for evictions and image pull failures => s2 | 2 | Evictions and pull errors are the classic edge failures. Example: You find pods evicted after the outage and a missing image
- Reinstall K3s on the site => s2 | 1 | This risks data and does not find the cause. Example: The datastore is wiped and the problem repeats
- Wait for it to recover => end-fail | 0 | A restart loop does not fix itself. Example: Customers stay affected

### s2
text: You have found the cause. How do you restore service at the site safely?
- Load the image from the local mirror, bring the pods back and take a snapshot => s3 | 2 | It fixes the cause and records a safe point. Example: The site runs again with a fresh snapshot
- Force delete all pods and namespaces => s3 | 1 | This can destroy data and config. Example: The database volume is gone
- Disable the firewall => end-fail | 0 | It adds risk and does not help. Example: A new problem appears

### s3
text: Service is back. What changes so the same outage does not repeat at other sites?
- Mirror images on site, lengthen tolerations, update by pull in rings and alert on a missing heartbeat => end-win | 2 | This covers the whole failure chain. Example: The next outage is a non event
- Ask the store to restart the router daily => end-ok | 1 | It treats a symptom. Example: Outages continue
- Do nothing until it happens again => end-fail | 0 | Nothing changes. Example: The same restarts return

### end-win
end: win
text: The site is back, its images are local, tolerations are tuned and a heartbeat alert catches silence early.
takeaway: At the edge, design for the link to be down and prove it with a test.

### end-ok
end: ok
text: Service is back but the design is unchanged.
takeaway: Fix the design too, or the next outage will repeat.

### end-fail
end: fail
text: The site stayed down or data was lost. The same failure is likely to return at the next outage.
takeaway: Never wipe a site to fix a restart loop. Find the cause first.
