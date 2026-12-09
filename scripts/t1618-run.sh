#!/usr/bin/env bash
set -u
cd "$(dirname "$0")/.."
source /tmp/t1358/node-env.sh
root="$PWD/계측/T1618_2026-12-04"
mkdir -p "$root"
for cap in 50 100 200; do
  dir="$root/cap-$cap"
  mkdir -p "$dir"
  T1618_CAP="$cap" T1589_PROBE="$dir" NODE_OPTIONS="--require $PWD/scripts/lib-t1618-probe.js" timeout --signal=TERM --kill-after=10s 1800 node scripts/t1331-run.js /tmp/t1618-runs "cap-$cap" hanbando 1020 25 --env "T1195_HUNT_REAL=1,T1331_BEAST_BODY=1,T1331_BEAST_SCALE=5000,T1393_HUNT_CHASE=1,T1316_BODY_CLOCK=1,T1316_SUBSTEP=1,T1326_HUNT_CLOCK=1,T1351_MINE_CLOCK=1,VILLAGE_NPC_CAP=Infinity,VILLAGE_CARAVAN_MAX=60,T1499_VCLOCK_WALK=1" > "$dir/launch.log" 2>&1
  rc=$?
  [ -f "/tmp/t1618-runs/cap-$cap.done" ] && cp "/tmp/t1618-runs/cap-$cap.done" "$dir/run.json"
  echo "$rc" > "$dir/exit-code"
  if [ "$rc" -ne 0 ] || [ ! -f "$dir/summary.json" ]; then echo "failed-$cap" > "$root/done"; exit 1; fi
done
echo complete > "$root/done"
