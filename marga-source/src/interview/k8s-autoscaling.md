## Why does the HPA never scale a pod with a large CPU request?
level: junior
Utilization is measured against the request. If a pod requests two cores and uses a tenth of a core, it reads as five percent and never reaches the target. Lowering the request to match real usage lets the HPA react and also frees capacity on the nodes.

## How does the HPA calculate the number of replicas?
level: mid
It multiplies the current replicas by the ratio of the current metric to the target and rounds up. With several metrics it computes each and takes the largest. A tolerance around ten percent avoids tiny changes, and behavior policies and stabilization windows control how fast it moves.

## Can you run the VPA and the HPA together?
level: mid
Yes if they do not act on the same metric. A common pattern is VPA on memory with the HPA on CPU or a custom metric, or the VPA in Off mode as an advisor. Both on CPU makes each change the input of the other and causes oscillation.

## When would you choose KEDA over a plain HPA?
level: mid
For event driven workers such as queue consumers, where queue length or lag is a better signal than CPU, and when I want to scale to zero. KEDA feeds an HPA for one to many and activates the workload from zero. I cap the maximum by what the downstream can bear.

## How does Karpenter reduce cost compared with fixed node groups?
level: senior
It launches nodes sized to the pending pods from a wide set of instance types, uses spot where allowed, and consolidates by moving pods off empty or underused nodes. I limit each NodePool, use disruption budgets, protect long jobs with do not disrupt, and diversify spot types.
