## The image that fails only on the new rack
level: junior
Servers built from the same image boot fine in racks 1 to 8 but fail in rack 9.

```text
$ journalctl -b -p err | head -3
bnxt_en 0000:3b:00.0: firmware version check failed
$ cat /etc/image-release
web-base 2026.12.1
$ dmidecode -s system-product-name
R650xs-B
```
? What is the most likely cause?
+ The image lacks a driver or firmware needed by the new hardware model, so test images on every hardware model
- The image is too old to boot anywhere
- DNS is down in rack 9
- The wrong time zone is set
why: The message names a network card driver and firmware check. The hardware differs in rack 9, so add that model to the image tests.

## A scan flags the same finding on every host
level: junior
A compliance scan reports an insecure SSH setting on all 200 servers.

```text
$ oscap xccdf eval --profile cis_server_l1 results.xml | grep -c fail
74
$ grep PermitRootLogin /etc/ssh/sshd_config
PermitRootLogin yes
```
? Where should the fix go?
+ In the image build, then replace the hosts from the new image
- On each host by hand, one at a time
- In the scan tool, by hiding the finding
- Nowhere, because the scan is wrong
why: The same setting on every host comes from the shared image. Fix it once in the build and roll out new machines.

## Promotion without a test result
level: mid
The pipeline allows an image to move to production.

```text
image: web-base 2026.12.3
build: passed
smoke test: not run
scan: 2 critical
signature: present
```
? What should the pipeline do?
+ Block promotion because the smoke test did not run and critical findings are open
- Promote it because the build passed
- Promote it because it is signed
- Delete the image
why: A signature only says who built it. Promotion needs passing tests and a scan within policy.

## Rollback to nothing
level: mid
A bad image reached half the web tier. You try to roll back.

```text
$ aws ec2 describe-images --owners self --filters Name=name,Values=web-base-2026.11.*
{
    "Images": []
}
```
? What went wrong and what is the fix?
+ The previous image was deleted too early, so keep the last few production images and test rollback
- The cloud lost the image
- The autoscaling group needs a new name
- The rollout was too slow
why: A cleanup removed the last good image. Retention rules should keep recent production images.

## Which hosts have the flawed library
level: mid
A serious flaw is announced in a library. You need the list of affected images today.

```text
$ ls sboms | wc -l
0
$ aws ec2 describe-images --owners self --query 'length(Images)'
312
```
? What would have made this a one minute question?
+ An SBOM stored with every image at build time, searched for the library
- Logging in to all hosts one by one
- Asking each team by email
- Waiting for the vendor to say
why: An SBOM lists contents per image. Without one, you must inspect machines.

## Drift on one host
level: senior
One server behaves differently after a reboot.

```text
$ aide --check | head -3
Changed entries: 1
changed: /etc/sysctl.d/99-local.conf
$ cat /etc/image-release
web-base 2026.11.2
```
? What is the best action?
+ Replace the host from the current image and move any needed setting into the image or configuration layer
- Edit the file back by hand and move on
- Add the file to the ignore list
- Reboot again
why: The file was edited by hand. Replacing the host restores a known state, and a real need goes upstream.
