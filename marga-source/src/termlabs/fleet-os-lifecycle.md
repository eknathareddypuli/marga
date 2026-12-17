## Reboot one node at a time
id: fo-reboot-lock
module: fleet-os-lifecycle
level: Intermediate
minutes: 10
lesson: fleet-os-lifecycle/updating-immutable-hosts-safely
engine: Simulated Linux with configuration files
summary: The update agent may reboot every node at once. Limit it to one node and add a night window.
@@ story
After last night half the cluster was NotReady. The reboot agent settings allow all nodes to restart together and have no time window. Make updates safe for production.
@@ goals
- Set the concurrency to 1.
- Set a reboot window from 02:00 to 05:00.
- Keep the drain setting on.
@@ hints
- `cat /home/user/kured/values.yaml` shows concurrency and the window.
- Set concurrency: 1, startTime: "02:00" and endTime: "05:00".
- `sed -i` can change each line, or rewrite the file with echo.
@@ world
{"cwd": "/home/user"}
@@ file /home/user/kured/values.yaml
concurrency: 12
startTime: "00:00"
endTime: "23:59"
drain: true

@@ checks
[
 {
  "t": "contains",
  "path": "/home/user/kured/values.yaml",
  "label": "one node at a time",
  "re": "^concurrency: 1$",
  "flags": "m"
 },
 {
  "t": "contains",
  "path": "/home/user/kured/values.yaml",
  "label": "the window starts at 02:00",
  "re": "^startTime: \"02:00\"",
  "flags": "m"
 },
 {
  "t": "contains",
  "path": "/home/user/kured/values.yaml",
  "label": "the window ends at 05:00",
  "re": "^endTime: \"05:00\"",
  "flags": "m"
 },
 {
  "t": "contains",
  "path": "/home/user/kured/values.yaml",
  "label": "drain stays on",
  "re": "^drain: true",
  "flags": "m"
 }
]
@@ explain
The image was fine. The outage came from every node updating at the same moment. One node at a time inside a quiet window means a bad release stops after the first node.
@@ solution
sed -i "s/^concurrency: 12/concurrency: 1/" /home/user/kured/values.yaml
sed -i "s/^startTime: .*/startTime: \"02:00\"/" /home/user/kured/values.yaml
sed -i "s/^endTime: .*/endTime: \"05:00\"/" /home/user/kured/values.yaml
cat /home/user/kured/values.yaml

## Put the canary group on the early channel
id: fo-canary-channel
module: fleet-os-lifecycle
level: Intermediate
minutes: 8
lesson: fleet-os-lifecycle/edge-fleets-without-onsite-staff
engine: Simulated Linux with configuration files
summary: All edge groups follow the same update channel. Move only the canary group to the beta channel.
@@ story
Every store gets updates the moment they are released, with no early warning. The plan is that the canary group, three test stores, follows the beta channel so problems show up there first.
@@ goals
- Set the canary group to the beta channel.
- Keep the stores and warehouses on stable.
- Do not remove any group.
@@ hints
- `cat /home/user/fleet/groups.yaml` shows each group and its channel.
- Only the canary line should change.
- `sed -i "/name: canary/{n;s/stable/beta/}" /home/user/fleet/groups.yaml`.
@@ world
{"cwd": "/home/user"}
@@ file /home/user/fleet/groups.yaml
- name: canary
  channel: stable
- name: stores
  channel: stable
- name: warehouses
  channel: stable

@@ checks
[
 {
  "t": "contains",
  "path": "/home/user/fleet/groups.yaml",
  "label": "the canary group is on beta",
  "re": "name: canary\\n\\s+channel: beta"
 },
 {
  "t": "contains",
  "path": "/home/user/fleet/groups.yaml",
  "label": "stores stay on stable",
  "re": "name: stores\\n\\s+channel: stable"
 },
 {
  "t": "contains",
  "path": "/home/user/fleet/groups.yaml",
  "label": "warehouses stay on stable",
  "re": "name: warehouses\\n\\s+channel: stable"
 }
]
@@ explain
A canary group sees each release first. If it breaks, the stores that earn money never receive it. Without a different channel the canary offers no early warning.
@@ solution
cat /home/user/fleet/groups.yaml
sed -i "/name: canary/{n;s/stable/beta/}" /home/user/fleet/groups.yaml
cat /home/user/fleet/groups.yaml

## Place ten servers where the power is
id: fo-power-placement
module: fleet-os-lifecycle
level: Intermediate
minutes: 10
lesson: fleet-os-lifecycle/datacentre-lifecycle-and-capacity-planning
engine: Simulated Linux with configuration files
summary: Ten servers need 7.5 kW. Read the row power report and record the one row that can take them.
@@ story
Ten new servers can draw 7.5 kW at full load. The capacity report counts rack units, but the power report shows how much of each row feed is already used. Pick the row with enough headroom and say so in the placement file.
@@ goals
- Read the power report for each row.
- Write the chosen row in /home/user/placement.txt.
- Do not name a row without enough headroom.
@@ hints
- `cat /home/user/dc/power.csv` lists capacity and use in kW per row.
- Headroom is capacity minus used. It must be at least 7.5.
- Row c has 0.2 kW free. One row has more than 8 kW free.
@@ world
{"cwd": "/home/user"}
@@ file /home/user/dc/power.csv
row,capacity_kw,used_kw
row-a,18,16.9
row-b,18,17.5
row-c,18,17.8
row-d,18,9.4

@@ file /home/user/placement.txt


@@ checks
[
 {
  "t": "contains",
  "path": "/home/user/placement.txt",
  "label": "the placement names row d",
  "re": "row-d"
 },
 {
  "t": "contains",
  "path": "/home/user/placement.txt",
  "label": "no overfull row is named",
  "re": "row-[abc]\\b",
  "not": true
 }
]
@@ explain
Space is rarely the first limit in a datacentre. Power is. Compare headroom in kilowatts with the full load of what you add, and keep a margin so the loss of one feed does not overload the other.
@@ solution
cat /home/user/dc/power.csv
echo "place the ten servers in row-d" > /home/user/placement.txt
cat /home/user/placement.txt

