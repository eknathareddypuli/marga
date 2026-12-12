## The restore nobody could start
level: mid
The database was restored but the application login failed because identity had no backup.

```text
$ restore-status
database: restored in 41m
identity: not restored (no backup configured)
app login: FAILED
```
? What should the plan have included?
+ Identity and DNS in the dependency order, with tested restores
- A bigger database server
- A faster network cable
why: Applications depend on identity and DNS, so they must be restored first.

## The backups that vanished with the admin
level: senior
An attacker with a stolen admin login deleted the repository in the same account.

```text
$ backup-cli list --repo prod
repository not found
$ audit-log | grep delete
02:14 admin-svc delete-repository prod
```
? What design would have saved the data?
+ A copy in a separate account with a compliance mode lock and no delete rights for the backup service
- More frequent jobs in the same account
- A longer password for the admin
why: No single credential should be able to reach every copy.

## The restore that took four days
level: senior
Nobody had timed the full path and rebuilding and validating took most of the time.

```text
$ restore-log summary
locate backup: 3h 10m
copy data: 5h
rebuild hosts: 31h
validate: 18h
```
? What is the best next step?
+ Automate host builds and validation, then re-test the full recovery against the RTO
- Skip testing to save time
- Increase the backup size
why: Measured recovery time shows what to automate or fix.

## Restored straight back into the attacker
level: senior
Servers were restored on the old network and encrypted again the next day.

```text
$ edr-alerts --since 36h
09:02 beacon from restored-app-01 to known bad host
09:40 encryption started on restored-db-02
```
? What should have been done?
+ Rebuild identity and hosts in a clean room, reset credentials and restore in stages with monitoring
- Restore faster
- Turn off monitoring
why: The attacker still held credentials, so a clean environment was needed.

## The nightly job that quietly stopped
level: mid
Jobs reported success but the archive had no changed files for 41 days.

```text
$ backup-report --system billing
last job: success (0 files changed)
last data change: 41 days ago
```
? Which alert would have caught it?
+ Alerts on backup age and size, with coverage reports
- An alert on job failure only
- An alert on screen brightness
why: A job can succeed while backing up nothing.
