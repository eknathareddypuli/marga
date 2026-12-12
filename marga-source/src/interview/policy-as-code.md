## Where would you enforce a rule such as no privileged containers?
level: junior
At more than one point. The pull request check with Conftest gives fast feedback, and admission through Kyverno, Gatekeeper or a built in policy stops anything that skips the pipeline. An audit scan then finds drift in objects that already run. Each point catches what the others miss.

## How do you introduce a new policy without breaking teams?
level: mid
I run it in audit or dryrun mode first and read the report for a couple of weeks, then warn, then enforce for new objects, and finally enforce everywhere after existing violations are fixed or excepted. Every step is announced with a date and each message tells the developer what to change.

## When would you pick Rego over Kyverno?
level: mid
Rego is better when I need the same rules for Terraform plans, CI and applications, or when a rule joins data across several objects. Kyverno is easier for teams that know YAML and want generate and mutate rules. For a few simple checks the built in admission policy has the fewest moving parts.

## What happens when the admission webhook is down?
level: senior
It depends on the failure policy. With Ignore every request is allowed and policy is silently off, and with Fail requests are rejected and deploys stop. I choose per rule, run several replicas with a disruption budget, exclude system namespaces so the fix can be applied, and alert on webhook errors.

## How do you handle exceptions to a policy?
level: senior
As recorded objects with an owner, a reason and an end date, reviewed in the same pull request process and listed monthly. Exceptions with no expiry only grow. If the same exception is requested often, the rule or its guidance is wrong and I change that instead.
