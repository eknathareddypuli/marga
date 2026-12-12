---
title: A ransomware recovery runbook
minutes: 14
summary: Follow a clear order: contain, preserve evidence, decide, rebuild from a clean room, restore, validate and return to service without letting the attacker back in.
---

In a ransomware incident the pressure is high and the order of steps matters. Restoring too early onto a compromised network, or into infected systems, can lose everything twice.

## What you will learn

- Contain first
- Preserve evidence
- Decide with facts
- Clean room rebuild
- Return to service

## Contain

Cut the spread before anything else: isolate affected hosts and network segments, disable compromised accounts and block known malicious addresses. Do not power machines off if memory evidence matters; isolate them from the network instead. Switch off or protect backup jobs so they do not overwrite good copies with encrypted data.

## Preserve evidence

Keep logs, disk and memory images, and the ransom note. This supports the investigation, insurance and law enforcement. Write down every action with the time. It is also how you will learn how the attacker got in, which you must close before restoring.

## Decide with facts

Find the last known good restore point by checking when encryption or data staging began, which is often earlier than the note. Estimate recovery time from your tested numbers. Paying is a legal, ethical and business decision that does not guarantee data back; involve legal counsel and your insurer early, and never make it by yourself in the first hour.

## Rebuild in a clean room

Build a clean environment first: new identity infrastructure, reset credentials and keys, fresh hosts from trusted images. Restore data into it in dependency order. Scan restored data and systems before connecting them. Do not restore onto the compromised network, or the attacker is still inside.

```text
clean identity -> clean network -> restore data -> scan -> validate -> reconnect in stages
```

## Return in stages

Bring services back by tier with monitoring turned up and extra detection on. Reset every password, token and certificate that could have been seen. Close the entry point, then run a review: what was lost, what was slow, what to change. Update the runbook and tests.

```diagram
title: A ransomware recovery runbook
node: c | Contain | 0 | 0 | Isolated. | Spreading. | security
node: e | Evidence | 1 | 0 | Preserved. | Lost. | store
node: r | Clean room | 2 | 0 | Rebuilt. | Reinfected. | service
node: s | Staged return | 3 | 0 | Monitored. | All at once. | service
edge: c | e
edge: e | r
edge: r | s
```

## Incident: Restored straight back into the attacker

> **Incident:** A company restored servers on the same network the day after an attack and was encrypted again.

```console
$ edr-alerts --since 36h
09:02 beacon from restored-app-01 to known bad host
09:40 encryption started on restored-db-02
(this is a simulated illustration, not a real incident)
(this is a simulated illustration, not a real incident)
```

The attacker still held domain admin credentials and a persistence task. The second incident cost more than the first. The team then rebuilt identity in a clean environment, reset every credential and restored in stages with monitoring.

## Common mistakes

- Restoring before containing the attacker.
- Rebooting or wiping machines and losing evidence.
- Letting backup jobs overwrite good copies.
- Reusing credentials and keys that may be known.
- Making a payment decision alone and early.

```quiz
Q: What comes first in a ransomware response?
+ Contain the spread by isolating affected systems and accounts
- Restore every backup immediately :: The attacker may still be present.
- Pay quickly :: It does not guarantee recovery.
- Reinstall the OS on all machines :: This destroys evidence and may not stop spread.
> Containment stops further damage.

Q: Why find the earliest sign of compromise?
+ The last good restore point may be before the ransom note appeared
- To get the blame :: The aim is a clean restore.
- To shorten logs :: Not the purpose.
- It is not needed :: Restoring infected data would repeat the problem.
> Attackers often wait before encrypting.

Q: What is a clean room rebuild?
+ Building new identity, network and hosts, then restoring data into them
- Restoring onto the old network :: The attacker may still be there.
- Cleaning the office :: Not related to systems.
- Deleting all backups :: This removes recovery options.
> You must not reconnect compromised parts.

Q: Why return services in stages?
+ To watch for reinfection and limit the damage if something is missed
- It makes everything faster :: Stages take longer but are safer.
- It avoids testing :: Testing is still required.
- It removes the need for monitoring :: More monitoring is needed.
> Staged return gives a safety margin.
```

```cards
First step? :: Contain
Evidence? :: Logs, images, ransom note, action timeline
Clean room? :: New identity and hosts before restoring data
Reset what? :: Every credential, token and key that may be known
```
