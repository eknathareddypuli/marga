---
title: Backup and ransomware recovery
summary: Objectives, the 3-2-1-1-0 rule, immutability commands, restore test checks and a ransomware response order.
module: backup-recovery
---

## Objectives and rules
| Term | Meaning |
|---|---|
| RPO | Most data you can lose, in time |
| RTO | Longest the service can be down |
| 3-2-1-1-0 | 3 copies, 2 media, 1 off site, 1 immutable or offline, 0 errors after testing |
| Crash consistent | Like a power cut, needs recovery |
| Application consistent | Flushed first, starts cleanly |

## Lock a copy against deletion
```bash
aws s3api put-object-lock-configuration --bucket backups-vault \
  --object-lock-configuration '{"ObjectLockEnabled":"Enabled","Rule":{"DefaultRetention":{"Mode":"COMPLIANCE","Days":30}}}'
aws s3api get-object-retention --bucket backups-vault --key db/latest.tar
```

## Prove that a delete fails
```bash
aws s3api delete-object --bucket backups-vault --key db/latest.tar --version-id "$VID"
# expected: AccessDenied while retention is active
```

## Verify a restored file set
```bash
sha256sum -c manifest.sha256
tar -tzf db-backup.tar.gz | head
```

## Verify a restored database
```bash
pg_restore --list db.dump | head
psql -d restored -c "select count(*) from orders;"
psql -d restored -c "select max(created_at) from orders;"
```

## Backups older than the RPO
```bash
find /srv/backups -name '*.tar.gz' -mmin -1440 | wc -l
ls -lt /srv/backups | head -5
```

## Ransomware response order
```text
1. Contain: isolate hosts, disable accounts, protect backup jobs
2. Preserve: logs, images, ransom note, action timeline
3. Decide: last good restore point, legal and insurer involved
4. Clean room: new identity and hosts, reset credentials and keys
5. Restore by dependency order, scan, validate
6. Return in stages with extra monitoring
```

> **Warning:** A backup the same admin account can delete is not safe from ransomware. Keep one copy in a separate account with a lock.

> **Warning:** Do not restore onto a network the attacker may still control. Rebuild identity first in a clean environment.

> **Warning:** A successful backup job proves only that files were written. Restore into isolation and check the data.

> **Warning:** Encrypted backups are lost without their keys. Store and back up keys separately and test restoring with them.
