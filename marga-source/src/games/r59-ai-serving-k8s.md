## The model that was ready too early
module: ai-serving-k8s
level: Advanced
minutes: 7
lesson: ai-serving-k8s/the-shape-of-inference-on-kubernetes
summary: Traffic is rising, new model pods are marked ready but requests to them time out.
intro: Traffic is rising, new model pods are marked ready but requests to them time out.

### s1
text: What is the first thing to look at? Choose the best next step.
- Pod logs to see whether the model finished loading => s2 | 2 | The logs show the weights are still loading. Example: The check passes.
- The DNS zone => s2 | 1 | A weaker choice that leaves risk. Example: The problem returns later.
- The node disk label => end-fail | 0 | This makes things worse. Example: The outage grows.

### s2
text: What do you change right now? Choose the best next step.
- Route traffic away from pods that cannot serve and wait for loading to finish => s3 | 2 | Sending traffic to unready pods keeps the timeouts going. Example: The check passes.
- Scale to a hundred pods => s3 | 1 | A weaker choice that leaves risk. Example: The problem returns later.
- Delete the model => end-fail | 0 | This makes things worse. Example: The outage grows.

### s3
text: How do you fix the cause? Choose the best next step.
- Make readiness require a loaded model and a test prompt => s4 | 2 | Ready must mean the pod can answer. Example: The check passes.
- Remove the readiness probe => s4 | 1 | A weaker choice that leaves risk. Example: The problem returns later.
- Use fewer GPUs => end-fail | 0 | This makes things worse. Example: The outage grows.

### s4
text: What helps the next scale up? Choose the best next step.
- Cache weights near the node and scale on waiting requests => end-win | 2 | Fast starts and the right signal reduce the gap. Example: The check passes.
- Scale on CPU => end-ok | 1 | A weaker choice that leaves risk. Example: The problem returns later.
- Add a longer timeout only => end-fail | 0 | This makes things worse. Example: The outage grows.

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
