#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
source /tmp/t1358/node-env.sh
export VILLAGE_CARAVAN_MAX=60
export T1640_OUT="$PWD/계측/T1640_2026-12-06/days.jsonl"
export NODE_OPTIONS="--max-old-space-size=4096 --require $PWD/scripts/t1640-probe.js"
timeout --signal=INT --kill-after=10 1800 node scripts/t1331-run.js /tmp/t1640-run all9 hanbando 1020 200 --env 'VILLAGE_NPC_CAP=Infinity,T1331_BEAST_SCALE=5000,T1243_FARM_ON=1,T1316_BODY_CLOCK=1,T1316_SUBSTEP=1,T1326_HUNT_CLOCK=1,T1351_MINE_CLOCK=1,T1195_HUNT_REAL=1,T1331_BEAST_BODY=1,T1393_HUNT_CHASE=1,T1432_NPC_DEATH=1' > /tmp/t1640-launch.log 2>&1
