#!/bin/bash
set -eu
cd /workspace/Mini-T1531
export PATH=/workspace/scratch/node-v22.23.4-linux-x64/bin:$PATH
out=/workspace/Mini-T1531/계측/T1639_2026-12-06
test -f "$out/ready-for-final400.json"
test ! -e "$out/400.started"
export VILLAGE_NPC_CAP=1
export NODE_OPTIONS="--require $out/counts-hook.js"
python3 "$out/run-one.py" 400 3600 -- node scripts/server-baseline-check.js --make "$out/observed400.json" --days 400 --seeds 1020 --par 1 --vclock
node "$out/audit400.js"
