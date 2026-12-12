## The answer that quoted a stranger
module: ai-observability
level: Advanced
minutes: 7
lesson: ai-observability/logging-privacy-and-incident-response-for-ai
summary: A user sees another customer text in an AI answer. Contain it, find the cause and prevent a repeat.
intro: A customer sent a screenshot: the assistant answer contained a sentence written by someone else. The feature is live for thousands of users. You must contain the leak and fix the cause.

### s1
text: A customer has sent a screenshot with someone else text in an answer. What do you do first?
- Switch the feature to a safe response and preserve traces and versions => s2 | 2 | This stops further exposure and keeps the evidence. Example: No more answers include other customer text
- Wait for more reports before acting => s2 | 1 | Each hour may expose more data. Example: More customers are affected
- Delete all logs to be safe => end-fail | 0 | This destroys the evidence you need. Example: The cause cannot be found

### s2
text: The feature is paused. How do you find out where the other text came from?
- Read the trace for the answer and check which index and prompt version ran => s3 | 2 | Traces tie the answer to the exact change. Example: A new chat history index mixed customers
- Ask the model what happened => s3 | 1 | The model cannot reliably explain its own context. Example: You get a confident but unsupported guess
- Restart the servers => end-fail | 0 | A restart does not remove bad data in an index. Example: The leak returns

### s3
text: The cause is known. How do you stop this happening again?
- Roll back the index, scope retrieval to the customer, add a test and redact stored text => end-win | 2 | Each step removes a cause or a risk. Example: The next change is blocked until the test passes
- Tell users not to type private data => end-ok | 1 | This does not fix the system. Example: The leak can still happen
- Turn off evaluation => end-fail | 0 | It removes a safety net. Example: Regressions go unseen

### end-win
end: win
text: The leak is contained, the cause is fixed and a test now guards against a repeat.
takeaway: Stop harm first, keep evidence, then fix the cause and add a test.

### end-ok
end: ok
text: The leak is contained but the cause could return.
takeaway: Add a scoping test and review access to raw logs before turning the feature on again.

### end-fail
end: fail
text: The leak continued or the evidence was lost.
takeaway: Never delete evidence or wait while data is exposed.
