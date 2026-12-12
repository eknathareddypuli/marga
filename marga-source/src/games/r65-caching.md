## The cache that fell over at noon
module: caching
level: Intermediate
minutes: 7
lesson: caching/operating-and-monitoring-a-cache
summary: Redis restarts at peak and the database struggles. Recover and prevent a repeat.
intro: Redis was restarted at noon and came back empty. Pages are failing and the database CPU is at 100 percent. You must restore service and fix the design.

### s1
text: The database is at full CPU and pages are failing. What do you do first?
- Limit traffic to the database with a rate limit or breaker and pre-load the hottest keys => s2 | 2 | This protects the database while the cache warms. Example: Latency falls as hot keys return
- Restart the database => s2 | 1 | It does not fix the cause and adds downtime. Example: Both layers are now cold
- Wait for the cache to fill by itself => end-fail | 0 | It fills too slowly under full load. Example: The outage continues

### s2
text: The database has calmed down. How do you bring the full traffic back to the cache?
- Return traffic in steps and watch hit ratio and database load => s3 | 2 | A gradual return avoids a second spike. Example: The hit ratio climbs and the database settles
- Send all traffic at once => s3 | 1 | This repeats the stampede. Example: The database fails again
- Disable all timeouts => end-fail | 0 | Slow calls pile up. Example: Requests hang

### s3
text: Service is stable again. What do you change so a restart cannot cause this again?
- Restart off peak, add a circuit breaker, jitter TTLs and alert on hit ratio => end-win | 2 | Each change removes one part of the failure chain. Example: The next restart goes unnoticed
- Never restart Redis => end-ok | 1 | Maintenance is still needed. Example: Patching is delayed
- Remove the cache => end-fail | 0 | The database cannot serve the full load. Example: Latency rises for everyone

### end-win
end: win
text: Service is back, the database was protected and the restart plan is safer.
takeaway: A cache outage is a database load event, so plan the fallback and the warm up.

### end-ok
end: ok
text: Service is back but the same risk remains.
takeaway: Fix the design too, or the next restart will repeat the incident.

### end-fail
end: fail
text: The database stayed overloaded or data was lost.
takeaway: Never send full traffic to a cold cache and an unprepared database.
