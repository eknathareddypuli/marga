#!/bin/sh
# Run the end-to-end suite in parallel shards on a snapshot of dist, then print one summary.
# Usage: tools/e2e-par.sh [shards]   (default 2). Extra environment such as SKIP and ONLY is passed through.
N=${1:-2}; SNAP=/tmp/marga-e2e-snap
rm -rf "$SNAP"; cp -r "$(dirname "$0")/../dist" "$SNAP"
i=0; while [ $i -lt $N ]; do
  SHARD="$i/$N" DIST="$SNAP" node "$(dirname "$0")/e2e.js" > "/tmp/e2e-shard-$i.log" 2>&1 &
  i=$((i+1))
done
wait
cat /tmp/e2e-shard-*.log | grep -E "^(PASS|FAIL)" | sort | uniq -c | sort -rn | head -0
P=$(cat /tmp/e2e-shard-*.log | grep -c "^PASS"); F=$(cat /tmp/e2e-shard-*.log | grep -c "^FAIL")
echo "e2e shards: $P passed, $F failed"; cat /tmp/e2e-shard-*.log | grep -A3 "^FAIL"
[ "$F" = "0" ]
