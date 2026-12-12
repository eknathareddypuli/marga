---
title: Backups that survive an attacker
minutes: 13
summary: Keep at least one copy that an attacker with admin rights cannot change or delete, by using immutability, separate accounts and separate credentials.
---

Ransomware operators know that backups decide whether you can say no, so they look for them early. A backup that the same admin account can delete is not safe from the people most likely to attack it.

## What you will learn

- How attackers go after backups
- Immutable storage
- Separate identity and accounts
- Offline and logically air gapped copies
- Protecting the keys

## Assume the admin account is stolen

If the account that runs production can also delete backups, then one stolen password deletes both. Design so that no single credential can destroy every copy. This is the main idea of the 3-2-1-1-0 rule: three copies, two media, one off site, one immutable or offline, and zero errors after testing.

## Immutability

Write once storage, such as S3 Object Lock in **compliance mode**, a vault lock or a hardened repository on Linux, refuses deletes and changes until the retention period ends. Governance modes can be lifted by privileged users, so pick the mode that fits your threat. Test that a delete really fails.

```bash
aws s3api put-object-retention --bucket backups-vault --key db/2026-12-12.tar \
  --retention Mode=COMPLIANCE,RetainUntilDate=2027-01-12T00:00:00Z
```

## Separate the identity

Put the backup copies in a separate account, subscription or project with its own administrators, its own single sign on rules and multi factor authentication. Give the backup software write access and no delete access. Two people, or an approval step, should be needed to shorten retention.

## Offline and logical air gaps

A copy that is not reachable from the network cannot be encrypted from it. That can mean tape taken off site, or a cloud vault that accepts data only through a one way path. The cost is slower restores, so use it for the final copy, not the first one you reach for.

## Protect the keys

Encrypted backups are only as safe as their keys. Keep keys in a separate system with its own access, back them up on their own schedule and test restoring with them. Losing the key is the same as losing the data, and a stolen key can expose it.

```diagram
title: Backups that survive an attacker
node: a | Attacker | 0 | 0 | Seeks backups. | Finds none. | security
node: i | Immutable copy | 1 | 0 | Cannot be deleted. | Deletable. | store
node: s | Separate account | 2 | 0 | Own admins. | Same admin. | security
node: k | Keys | 3 | 0 | Held apart. | Lost or stolen. | security
edge: a | i
edge: i | s
edge: s | k
```

## Incident: The backups that vanished with the domain admin

> **Incident:** An attacker with a stolen admin login deleted the primary backups.

```console
$ backup-cli list --repo prod
repository not found
$ audit-log | grep delete
02:14 admin-svc delete-repository prod
(this is a simulated illustration, not a real incident)
(this is a simulated illustration, not a real incident)
```

The backup repository lived in the same account as production and the admin role could delete it. A weekly copy in a separate account with a compliance lock was the only one left, and recovery began from it, one week behind.

## Common mistakes

- Keeping backups in the same account the attacker controls.
- Giving the backup service delete rights.
- Using a lock mode that an admin can remove.
- Never testing that a delete really fails.
- Keeping backup keys only in the system being backed up.

```quiz
Q: What does immutability give you?
+ Copies that cannot be changed or deleted until retention ends
- Faster backups :: Immutability is about protection, not speed.
- Smaller backups :: Size is unaffected.
- Automatic restores :: Restores still need a plan.
> An attacker cannot undo a write once copy.

Q: Why use a separate account for backups?
+ So a stolen production admin login cannot delete them
- It makes restores faster :: Separation does not speed restores.
- It reduces the data :: Data size is unchanged.
- It removes the need for MFA :: MFA is still needed.
> No single credential should reach every copy.

Q: What does 3-2-1-1-0 add to 3-2-1?
+ One immutable or offline copy and zero errors after testing
- One more server :: That is not the rule.
- One less copy :: It adds, not removes.
- Daily password changes :: Password hygiene is separate from the 3-2-1-1-0 copy rule.
> The rule links protection and verified restores.

Q: Why protect backup keys separately?
+ Losing them loses the data, and a stolen key can expose it
- Keys are never needed :: Encrypted backups need them.
- Keys make backups faster :: They do not change speed.
- Keys should sit next to the backup :: A thief would get both.
> Hold keys apart and test restoring with them.
```

```cards
Compliance mode lock? :: Retention cannot be shortened even by admins
Backup service rights? :: Write, not delete
Logical air gap? :: Copy reachable only through a controlled one way path
Keys stored where? :: In a separate system with its own access
```
