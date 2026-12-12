## The Monday the files were encrypted
module: backup-recovery
level: Advanced
minutes: 8
lesson: backup-recovery/ransomware-recovery-runbook
summary: Files are encrypting across the company. Contain it, choose a restore point and rebuild without letting the attacker back in.
intro: On Monday morning file shares show a ransom note and servers are slow. Backups exist but you are not sure they are safe. You lead the response and must recover without a second attack.

### s1
text: Files are encrypting across the company and a ransom note is on the shares. What do you do first?
- Isolate affected systems, disable compromised accounts and pause backup jobs that could overwrite good copies => s2 | 2 | Containment stops the spread and protects the backups. Example: The encryption stops growing
- Restore everything from last night at once => s2 | 1 | The attacker may still be present and the last backup may be infected. Example: Restored systems are encrypted again
- Power off every server and delete them => end-fail | 0 | This destroys evidence and may not remove the attacker. Example: The cause stays unknown

### s2
text: Containment is under way. How do you choose which backup to restore from?
- Find when the attacker first got in and when data staging began, then pick the last clean point before it => s3 | 2 | A clean point avoids restoring the attacker foothold. Example: Restored data passes scans
- Pick the newest backup because it has the most data => s3 | 1 | It may already contain the attacker tools. Example: Reinfection follows
- Pick the oldest backup to be safe => end-fail | 0 | You may lose months of data without need. Example: The business loses too much work

### s3
text: You have a clean restore point. How do you bring the services back?
- Rebuild identity and hosts in a clean room, reset credentials and restore by dependency order, then return in monitored stages => end-win | 2 | This removes the foothold and limits risk. Example: Services return with the attacker locked out
- Restore onto the old network to save time => end-ok | 1 | The attacker may still control it. Example: A second encryption begins
- Skip validation to meet the deadline => end-fail | 0 | Corrupt or infected data returns to users. Example: Problems appear in production

### end-win
end: win
text: The attack is contained, recovery used a clean point and the attacker is locked out.
takeaway: Contain first, choose a clean restore point and rebuild in a clean room.

### end-ok
end: ok
text: Services are back but credentials or the entry point may remain open.
takeaway: Reset credentials, close the entry point and add monitoring before calling it done.

### end-fail
end: fail
text: The attacker returned, or evidence and data were lost, so the company is still compromised.
takeaway: Never restore onto a compromised network or delete evidence.
