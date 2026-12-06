## Why is CPU a poor autoscaling signal for model serving?
level: junior
The limit is GPU compute and memory, and requests vary a lot in length, so CPU use does not follow demand. I scale on waiting requests per replica or concurrency, and I account for the minutes a new replica needs to load weights.

## What does the KV cache do and why does it matter for capacity?
level: mid
It holds attention data for each active request so the model does not recompute earlier tokens. It uses GPU memory, so it limits how many requests run at once. When it is full the server queues or rejects work, which shows up as higher time to first token.

## How does Dynamic Resource Allocation improve on device plugin counts?
level: mid
A claim can ask for a device by properties such as memory, and drivers can share or partition devices. A count treats every GPU as the same. DRA lets the scheduler place a large model on a large card and lets small models share one.

## How would you release a new model version?
level: mid
Send shadow traffic and compare quality and latency, then canary a small live share with error and latency budgets, using a golden set and live signals as gates. I keep the old model warm for fast rollback and use a new immutable artifact path for each version.

## How do you compare self hosting a model with a hosted API?
level: senior
I compute cost per thousand tokens for both at real volume. For self hosting that is GPU hours divided by tokens served, including idle time and engineering effort. Steady high volume favours self hosting, low or spiky traffic favours the API, and quality must be equal for the comparison to mean anything.
