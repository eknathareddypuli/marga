## Pin the base image
id: gi-pin-base-digest
module: golden-images
level: Beginner
minutes: 8
lesson: golden-images/building-images-with-packer
engine: Simulated Linux with configuration files
summary: A build template pulls a moving tag. Pin the base to an exact digest so the same input gives the same image.
@@ story
Two builds of the same template a week apart produced different images, and nobody knows why. The template uses the tag debian:12, which changes whenever the maintainers publish. The notes list the digest that was tested.
@@ goals
- Read the notes to find the tested digest.
- Change the source image to use the tag and the digest.
- Leave the rest of the template unchanged.
@@ hints
- `cat /home/user/build/NOTES` shows the tested digest.
- The form is debian:12@sha256:DIGEST.
- Use sed -i with a different delimiter, for example `s|debian:12|debian:12@sha256:...|`.
@@ world
{"cwd": "/home/user"}
@@ file /home/user/build/NOTES
Tested base digest: sha256:9f2c41ab77d0e1c3
Use it for every build until the next review.

@@ file /home/user/build/image.pkr.hcl
source "docker" "base" {
  image  = "debian:12"
  commit = true
}
build {
  sources = ["source.docker.base"]
}

@@ checks
[
 {
  "t": "contains",
  "path": "/home/user/build/image.pkr.hcl",
  "label": "the base image is pinned to the tested digest",
  "re": "image\\s*=\\s*\"debian:12@sha256:9f2c41ab77d0e1c3\""
 },
 {
  "t": "contains",
  "path": "/home/user/build/image.pkr.hcl",
  "label": "the commit setting is unchanged",
  "re": "commit\\s*=\\s*true"
 }
]
@@ explain
A tag points at whatever the maintainers published last. A digest points at one exact set of bytes. Pinning the digest makes two builds start from the same place, so a difference in the output has a cause you can find.
@@ solution
cat /home/user/build/NOTES
sed -i "s|debian:12|debian:12@sha256:9f2c41ab77d0e1c3|" /home/user/build/image.pkr.hcl
grep image /home/user/build/image.pkr.hcl

## Close the SSH gaps in the image
id: gi-harden-sshd
module: golden-images
level: Beginner
minutes: 8
lesson: golden-images/hardening-a-base-image
engine: Simulated Linux with configuration files
summary: Disable root login and password logins in the image configuration, then keep key logins working.
@@ story
The security scan failed the new image. It allows root to log in over SSH and accepts passwords. Fix the configuration that gets baked into the image and keep key based login on.
@@ goals
- Turn off root login.
- Turn off password authentication.
- Keep public key authentication enabled.
@@ hints
- `grep -E "Root|Password|Pubkey" /home/user/image/sshd_config` shows the three settings.
- Change yes to no for the first two only.
- `sed -i "s/^PermitRootLogin yes/PermitRootLogin no/" ...` and the same for PasswordAuthentication.
@@ world
{"cwd": "/home/user"}
@@ file /home/user/image/sshd_config
Port 22
PermitRootLogin yes
PasswordAuthentication yes
PubkeyAuthentication yes
X11Forwarding no

@@ checks
[
 {
  "t": "contains",
  "path": "/home/user/image/sshd_config",
  "label": "root login is off",
  "re": "^PermitRootLogin no",
  "flags": "m"
 },
 {
  "t": "contains",
  "path": "/home/user/image/sshd_config",
  "label": "password login is off",
  "re": "^PasswordAuthentication no",
  "flags": "m"
 },
 {
  "t": "contains",
  "path": "/home/user/image/sshd_config",
  "label": "key login is still on",
  "re": "^PubkeyAuthentication yes",
  "flags": "m"
 }
]
@@ explain
Hardening belongs in the image, not in a script someone runs later. Removing password and root login closes the most attacked doors, and keeping keys on means the team can still reach the host.
@@ solution
grep -E "Root|Password|Pubkey" /home/user/image/sshd_config
sed -i "s/^PermitRootLogin yes/PermitRootLogin no/" /home/user/image/sshd_config
sed -i "s/^PasswordAuthentication yes/PasswordAuthentication no/" /home/user/image/sshd_config
grep -E "Root|Password|Pubkey" /home/user/image/sshd_config

## Do not promote the failing image
id: gi-hold-promotion
module: golden-images
level: Intermediate
minutes: 10
lesson: golden-images/image-versioning-promotion-and-rollback
engine: Simulated Linux with configuration files
summary: A candidate image failed its smoke test. Block it, keep the stable pointer on the last good version and record why.
@@ story
Release 2026.12.3 is waiting to be promoted. The test report shows the application smoke test failed. The stable channel must keep pointing at 2026.11.2, and the candidate must be marked so nobody promotes it by mistake.
@@ goals
- Read the test report.
- Mark 2026.12.3 as blocked in the release list.
- Keep 2026.11.2 as stable.
@@ hints
- `cat /home/user/releases/tests.txt` shows which tests failed.
- The release list has one version per line with a channel at the end.
- `sed -i "s/2026.12.3 candidate/2026.12.3 blocked/" /home/user/releases/list.txt`.
@@ world
{"cwd": "/home/user"}
@@ file /home/user/releases/list.txt
web-base 2026.10.1 retired
web-base 2026.11.2 stable
web-base 2026.12.3 candidate

@@ file /home/user/releases/tests.txt
web-base 2026.12.3
  config-conformance  PASS
  cve-scan            PASS
  app-smoke           FAIL  permission denied on /var/log/webapp

@@ checks
[
 {
  "t": "contains",
  "path": "/home/user/releases/list.txt",
  "label": "the failing release is blocked",
  "re": "2026\\.12\\.3 blocked"
 },
 {
  "t": "contains",
  "path": "/home/user/releases/list.txt",
  "label": "the last good release stays stable",
  "re": "2026\\.11\\.2 stable"
 },
 {
  "t": "contains",
  "path": "/home/user/releases/list.txt",
  "label": "the failing release was not promoted",
  "re": "2026\\.12\\.3 stable",
  "not": true
 }
]
@@ explain
A release is promoted only when every gate passes. Marking the failed one as blocked leaves a clear record, and leaving stable alone means servers keep getting a known good image.
@@ solution
cat /home/user/releases/tests.txt
sed -i "s/2026.12.3 candidate/2026.12.3 blocked/" /home/user/releases/list.txt
cat /home/user/releases/list.txt

## The first boot script never ran
id: gi-cloud-init-runcmd
module: golden-images
level: Intermediate
minutes: 10
lesson: golden-images/kickstart-preseed-autoinstall-and-ignition
engine: Simulated Linux with configuration files
summary: cloud-init ignored a key in user-data. Read the status output and fix the misspelled key so first boot runs the setup.
@@ story
New instances boot but never install the monitoring agent. The saved output of cloud-init status and the log both complain about the user-data file. Find the problem and fix it without changing the command itself.
@@ goals
- Read the cloud-init log for the warning.
- Fix the misspelled key in user-data.
- Keep the install command unchanged.
@@ hints
- `grep -i warn /home/user/cloud/cloud-init.log` shows an unknown key.
- The correct key is runcmd, with no s.
- `sed -i "s/^runcmds:/runcmd:/" /home/user/cloud/user-data`.
@@ world
{"cwd": "/home/user"}
@@ file /home/user/cloud/cloud-init.log
cloud-init status: done
WARNING: Unknown top-level key runcmds ignored
module runcmd: nothing to run

@@ file /home/user/cloud/user-data
#cloud-config
runcmds:
  - [ sh, -c, "install-agent --enable" ]

@@ checks
[
 {
  "t": "contains",
  "path": "/home/user/cloud/user-data",
  "label": "the key is spelled correctly",
  "re": "^runcmd:",
  "flags": "m"
 },
 {
  "t": "contains",
  "path": "/home/user/cloud/user-data",
  "label": "the wrong key is gone",
  "re": "runcmds",
  "not": true
 },
 {
  "t": "contains",
  "path": "/home/user/cloud/user-data",
  "label": "the command is unchanged",
  "re": "install-agent --enable"
 }
]
@@ explain
cloud-init reports done even when it ignored part of the file, so a quiet success can hide a typo. Read the log for warnings, and test user-data on one instance before it goes into an image.
@@ solution
grep -i warn /home/user/cloud/cloud-init.log
sed -i "s/^runcmds:/runcmd:/" /home/user/cloud/user-data
cat /home/user/cloud/user-data

