#!/bin/bash
set -eu
cd /workspace/Mini-T1531
export PATH=/workspace/scratch/node-v22.23.4-linux-x64/bin:$PATH
out=/workspace/Mini-T1531/계측/T1977_2026-12-14
node -e "const assert=require('assert');for(const f of ['off-resume-summary','on-resume-summary'])assert(require('./계측/T1977_2026-12-14/'+f+'.json').exactWorldSame,'step 3 mismatch: no addendum');assert(!require('./계측/T1977_2026-12-14/400-summary.json').stopRequired);"
export T1977_ROOT=/workspace/Mini-T1531 T400_BUILD_ACT=0 VILLAGE_CARAVAN_MAX=0 T745_VCLOCK=1 VILLAGE_NPC_CAP=Infinity SBC_HOOK=1
export NODE_OPTIONS="--require $out/clear-observe.js --require $T1977_ROOT/scripts/server-baseline-check.js"
for kind in off on; do
 if test "$kind" = off; then flag=0; else flag=1; fi
 if test -f "$out/${kind}120-archive.json"; then continue; fi
 T1704_CLEAR_ONCE="$flag" python3 "$out/run-one.py" "${kind}120" 1790 -- node scripts/t1308-long-run.js 120 1020 --every 120 --dir "/workspace/scratch/t1977/${kind}120" --tag "$kind"
 python3 "$out/archive-board.py" "${kind}120"
done
node "$out/audit-long.js"
echo done > "$out/long120.done"
