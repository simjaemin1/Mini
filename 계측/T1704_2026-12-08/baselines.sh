#!/bin/bash
set -eu
cd /workspace/Mini-T1531
export PATH=/workspace/scratch/node-v22.23.4-linux-x64/bin:$PATH
out=/workspace/Mini-T1531/계측/T1704_2026-12-08
export VILLAGE_NPC_CAP=1 T1704_CLEAR_ONCE=0
export NODE_OPTIONS="--require $out/counts-hook.js"
for seed in 7 42; do
 python3 "$out/run-one.py" "baseline$seed" 3600 -- node scripts/server-baseline-check.js --make "$out/observed$seed.json" --days 400 --seeds "$seed" --par 1 --vclock
 node "$out/audit-baseline.js" "$seed"
done
