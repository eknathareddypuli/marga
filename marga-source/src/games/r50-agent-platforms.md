## The agent that made three hundred tickets
module: agent-platforms
level: Advanced
minutes: 7
lesson: agent-platforms/agent-reliability-budgets-approvals-and-kill-switches
summary: An incident agent retried a timed out tool and created hundreds of tickets. Stop it and make sure it cannot happen again.
intro: Your incident agent called the ticket tool, got a timeout and tried again. The ticket queue now has hundreds of duplicates and the agent is still running.

### s1
text: What do you do first? Choose the best next step.
- Flip the kill switch for the agent, then check the queue => s2 | 2 | Stop the damage first. Example: The agent is disabled within two minutes.
- Ask the agent to stop in the chat => s2 | 1 | The model may not obey and runs continue. Example: It creates twenty more tickets.
- Delete the ticket queue => end-fail | 0 | Destroys real tickets. Example: A genuine customer ticket is lost.

### s2
text: How do you clean up? Choose the best next step.
- List tickets by the agent and close the duplicates with a note => s3 | 2 | Targeted and reversible. Example: Only agent created duplicates are closed.
- Close every ticket from today => s3 | 1 | Catches real tickets too. Example: Customers hear nothing back.
- Leave them for the next week => end-fail | 0 | The queue stays noisy and on call misses real work. Example: A real outage ticket is buried.

### s3
text: What caused it? Choose the best next step.
- Read the trace: a timeout was retried and the tool had no request identifier or retry cap => s4 | 2 | Evidence from the run. Example: Each retry created a new ticket.
- Blame the model => s4 | 1 | The tool design allowed it. Example: The same bug returns with the next model.
- Assume it was a one off => end-fail | 0 | Nothing changes. Example: It repeats next month.

### s4
text: How do you prevent a repeat? Choose the best next step.
- Add idempotency keys, cap retries at three, require approval for bulk creation and practise the kill switch => end-win | 2 | Safe tools, limits and a tested stop. Example: A timeout now creates at most one ticket.
- Lower the model temperature => end-ok | 1 | Does not fix the tool. Example: A timeout still loops.
- Turn the agent off for good => end-ok | 1 | Safe but loses the value. Example: On call goes back to manual triage.

### end-win
end: win
text: The agent was stopped in minutes, duplicates were closed with a note, and tools, limits and approvals now keep a retry from becoming a flood.
takeaway: Stop first, then fix the tool with idempotency, retry caps, approvals and a tested kill switch.

### end-ok
end: ok
text: The immediate problem was handled but the underlying tool and limits are still weak.
takeaway: Fix the tool and the limits, not just the symptom.

### end-fail
end: fail
text: The choice made things worse, and the agent kept creating tickets or real work was lost.
takeaway: Stop the agent first, clean up narrowly and find the cause from the trace.
