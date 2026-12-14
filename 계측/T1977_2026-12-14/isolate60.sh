#!/bin/bash
set -eu
cd /workspace/Mini-T1531
export PATH=/workspace/scratch/node-v22.23.4-linux-x64/bin:$PATH
out=/workspace/Mini-T1531/계측/T1977_2026-12-14
kind=$(node -e "const fs=require('fs'),a=require('./계측/T1977_2026-12-14/off-resume-summary.json'),b=require('./계측/T1977_2026-12-14/on-resume-summary.json');if(a.exactWorldSame&&b.exactWorldSame)process.exit(3);const k=a.exactWorldSame?'on':'off';fs.writeFileSync('./계측/T1977_2026-12-14/isolation-choice.json',JSON.stringify({kind:k,offMismatch:!a.exactWorldSame,onMismatch:!b.exactWorldSame,reason:'At most two extra cold cases; prefer OFF as the simpler representative if both fail.'},null,2)+'\\n');process.stdout.write(k);")
if test "$kind" = off; then flag=0; warm=merged60; warmtag=merged; else flag=1; warm=on60-warm; warmtag=on; fi
export T1977_ROOT=/workspace/Mini-T1531 T400_BUILD_ACT=0 VILLAGE_CARAVAN_MAX=0 T745_VCLOCK=1 VILLAGE_NPC_CAP=Infinity SBC_HOOK=1 T1704_CLEAR_ONCE="$flag"
export NODE_OPTIONS="--require $out/clear-observe.js --require $T1977_ROOT/scripts/server-baseline-check.js"
arm(){
 local label="$1"
 python3 "$out/run-one.py" "$label" 1790 -- node scripts/t1308-long-run.js 60 1020 --cuts 32 --dir "/workspace/scratch/t1977/$label" --tag "$kind"
}
T1942_SNAP_LEAN=0 arm "${kind}60-lean0" &
lean_pid=$!
T1903_SNAP_CHEAP=0 arm "${kind}60-cheap0" &
cheap_pid=$!
set +e
wait "$lean_pid"; lean_rc=$?
wait "$cheap_pid"; cheap_rc=$?
set -e
test "$lean_rc" = 0 && test "$cheap_rc" = 0
node "$out/audit-pair.js" "$warm" "${kind}60-lean0" "$warmtag" "$kind" isolation-lean-summary
node "$out/audit-pair.js" "$warm" "${kind}60-cheap0" "$warmtag" "$kind" isolation-cheap-summary
python3 "$out/archive-board.py" "${kind}60-lean0"
python3 "$out/archive-board.py" "${kind}60-cheap0"
echo done > "$out/isolate60.done"
