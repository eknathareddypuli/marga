## Backups lost with the account
level: mid
An engineer deleted a cloud project and the backups stored in the same project were gone.

```text
$ gsutil ls gs://prod-shop-backups
BucketNotFoundException: 404 gs://prod-shop-backups bucket does not exist.
```
? What design prevents this?
+ Keep backups in a separate account with write only access and object lock
- Keep a second copy in the same account
- Rely on snapshots only
why: Backups need a different blast radius from the data they protect.

## A snapshot nobody could restore
level: mid
During a drill the team found their nightly etcd snapshots were empty files.

```text
$ ls -l /backup | tail -2
-rw-r--r-- 1 root root 0 Dec  1 02:00 etcd-2026-12-01-0200.db
-rw-r--r-- 1 root root 0 Nov 30 02:00 etcd-2026-11-30-0200.db
```
? What should the backup job do?
+ Check the snapshot status, compare size and alert when no valid snapshot is newer than the RPO
- Exit with success whatever happens
- Take snapshots less often
why: A backup job must prove the file is valid, not just that it ran.

## A partially failed backup nobody read
level: mid
A restore after an outage found that the database volume was never included.

```text
$ velero backup get | tail -3
NAME             STATUS            ERRORS   WARNINGS   CREATED
shop-20261130    PartiallyFailed   2        0          2026-11-30 02:00:04
shop-20261129    PartiallyFailed   2        0          2026-11-29 02:00:03
```
? What control would have caught it?
+ Alert on any backup that is not Completed and run monthly restore tests
- Read the logs once a year
- Increase the backup retention
why: Partial failures are silent unless something watches for them.

## Snapshots deleted with the volume
level: senior
A namespace was deleted by mistake and the snapshots disappeared with the volumes.

```text
$ kubectl get volumesnapshotclass csi-snapclass -o jsonpath='{.deletionPolicy}'
Delete
```
? What setting matters?
+ Use a snapshot class with deletionPolicy Retain for important data and keep an offsite copy
- Keep the policy as Delete
- Disable snapshots
why: The deletion policy decides whether the real snapshot survives the object.

## The drill that found a missing key
level: senior
A quarterly drill failed because the recovery region had no copy of the encryption key.

```text
$ kubectl -n shop-drill logs deploy/db-restore | tail -2
ERROR: could not decrypt backup: key arn:aws:kms:eu-west-1:111111111111:key/abc not found in region eu-central-1
```
? What belongs in the checklist?
+ Key replication, secrets, images and quotas in the recovery region
- Only the application manifests
- Nothing, the drill was enough
why: Dependencies outside the backup are found by drills, so list them.
