#!/bin/bash
set -eu
cd /workspace/Mini-T1531
export PATH=/workspace/scratch/node-v22.23.4-linux-x64/bin:$PATH
out=/workspace/Mini-T1531/계측/T1977_2026-12-14
export T1977_ROOT=/workspace/Mini-T1531 VILLAGE_NPC_CAP=1 T1704_CLEAR_ONCE=0
export NODE_OPTIONS="--require $out/counts-hook.js"
canonical=$(node -e "process.stdout.write(require('./계측/T1977_2026-12-14/canonical.json').path)")
sha256sum "$canonical" > "$out/canonical-before.sha256"
set +e
python3 "$out/run-one.py" sbc400 3600 -- node scripts/server-baseline-check.js "$canonical" --vclock --plan 1020:400 --par 1
compare_rc=$?
echo "$compare_rc" > "$out/sbc400-compare.exit"
sha256sum -c "$out/canonical-before.sha256" > "$out/canonical-after.txt"
node "$out/audit400.js"
