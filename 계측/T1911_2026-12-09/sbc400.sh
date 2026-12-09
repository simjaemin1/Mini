#!/bin/bash
set -eu
cd /workspace/Mini-T1531
export PATH=/workspace/scratch/node-v22.23.4-linux-x64/bin:$PATH
out=/workspace/Mini-T1531/계측/T1911_2026-12-09
export T1911_ROOT=/workspace/Mini-T1531 VILLAGE_NPC_CAP=1 T1704_CLEAR_ONCE=0
export NODE_OPTIONS="--require $out/counts-hook.js"
sha256sum 계측/서버기준선_2026-12-08_land1117.json > "$out/canonical-before.sha256"
set +e
python3 "$out/run-one.py" sbc400 3600 -- node scripts/server-baseline-check.js 계측/서버기준선_2026-12-08_land1117.json --days 400 --seeds 1020 --par 1 --vclock
sbc_rc=$?
sha256sum -c "$out/canonical-before.sha256" > "$out/canonical-after.txt"
echo "$sbc_rc" > "$out/sbc400-compare.exit"
node "$out/audit400.js"
