#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
if [ -f /tmp/t1358/node-env.sh ]; then source /tmp/t1358/node-env.sh; fi
node -e 'if(process.versions.node.split(".")[0]!=="22")throw Error("Node 22 required")'
export VILLAGE_CARAVAN_MAX=60
export T1700_OUT="${T1700_OUT:-$PWD/계측/T1700_2026-12-08}"
if [ -e "$T1700_OUT/days.jsonl" ] || [ -e "$T1700_OUT/days.jsonl.gz" ]; then echo "Choose a fresh T1700_OUT directory" >&2; exit 1; fi
export NODE_OPTIONS="--max-old-space-size=4096 --require $PWD/scripts/t1700-probe.js"
RUN_DIR="${T1700_RUN_DIR:-/tmp/t1700-run}"
mkdir -p "$T1700_OUT"
timeout --signal=INT --kill-after=10 1800 node scripts/t1331-run.js "$RUN_DIR" all9 hanbando 1020 200 --env 'VILLAGE_NPC_CAP=Infinity,T1331_BEAST_SCALE=5000,T1243_FARM_ON=1,T1316_BODY_CLOCK=1,T1316_SUBSTEP=1,T1326_HUNT_CLOCK=1,T1351_MINE_CLOCK=1,T1195_HUNT_REAL=1,T1331_BEAST_BODY=1,T1393_HUNT_CHASE=1,T1432_NPC_DEATH=1' > /tmp/t1700-launch.log 2>&1

cp "$RUN_DIR/all9.done" "$T1700_OUT/run.json"
