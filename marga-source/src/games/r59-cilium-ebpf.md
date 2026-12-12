## The default deny that broke DNS
module: cilium-ebpf
level: Advanced
minutes: 7
lesson: cilium-ebpf/cilium-architecture-and-the-ebpf-datapath
summary: A team enforced default deny in production and every service now fails at name lookup.
intro: A team enforced default deny in production and every service now fails at name lookup.

### s1
text: What do you check first? Choose the best next step.
- Look at dropped flows in Hubble for the namespace => s2 | 2 | Flows with verdicts show the denied DNS traffic. Example: The check passes.
- Read application logs for an hour => s2 | 1 | A weaker choice that leaves risk. Example: The problem returns later.
- Restart every node => end-fail | 0 | This makes things worse. Example: The outage grows.

### s2
text: How do you restore service? Choose the best next step.
- Add a rule that allows DNS to the cluster DNS service, then check drops fall => s3 | 2 | A narrow allow rule fixes the cause without removing protection. Example: The check passes.
- Delete all policies in every namespace => s3 | 1 | A weaker choice that leaves risk. Example: The problem returns later.
- Disable Cilium => end-fail | 0 | This makes things worse. Example: The outage grows.

### s3
text: How do you prevent a repeat? Choose the best next step.
- Use audit mode, write allow rules from real flows and enforce one namespace at a time => s4 | 2 | Observe first, then enforce in small steps. Example: The check passes.
- Tell people to be careful => s4 | 1 | A weaker choice that leaves risk. Example: The problem returns later.
- Never use policy => end-fail | 0 | This makes things worse. Example: The outage grows.

### s4
text: What else should be in place? Choose the best next step.
- A cluster wide DNS allow rule and a rollback plan => end-win | 2 | Common needs should be allowed once and a rollback should be ready. Example: The check passes.
- Nothing more => end-ok | 1 | A weaker choice that leaves risk. Example: The problem returns later.
- Larger nodes => end-fail | 0 | This makes things worse. Example: The outage grows.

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
