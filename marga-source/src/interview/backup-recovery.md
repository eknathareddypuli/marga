## What are RPO and RTO and how do you set them?
level: junior
RPO is the most recent data you can afford to lose, as time. RTO is how long the service can be down. I ask the business owners, write the numbers down, group systems into tiers and design backups and tests to meet each tier.

## What is the 3-2-1-1-0 rule?
level: mid
Three copies on two kinds of media, one off site, one immutable or offline, and zero errors after restore testing. The extra one and the zero are what protect against ransomware and silent corruption.

## How do you make backups safe against a stolen admin account?
level: mid
Keep one copy in a separate account with its own administrators and MFA, use immutable storage such as a compliance mode lock, give the backup service write but not delete rights, and require approval to shorten retention.

## How do you prove that your backups work?
level: senior
Automated restore tests into an isolated environment on a schedule, with checks on row counts, checksums and an application login, and a timed full recovery compared with the RTO. I report the percent of critical systems tested in the last quarter.

## Walk me through your first day of a ransomware incident.
level: senior
Contain by isolating hosts and disabling accounts, protect backup jobs, preserve evidence, find the last good restore point, involve legal and the insurer, then rebuild identity and hosts in a clean room, restore by dependency order, validate and return in stages with extra monitoring.
