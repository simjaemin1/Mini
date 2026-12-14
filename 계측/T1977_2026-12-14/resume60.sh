#!/bin/bash
set -eu
cd /workspace/Mini-T1531
export PATH=/workspace/scratch/node-v22.23.4-linux-x64/bin:$PATH
out=/workspace/Mini-T1531/계측/T1977_2026-12-14
export T1977_ROOT=/workspace/Mini-T1531 T400_BUILD_ACT=0 VILLAGE_CARAVAN_MAX=0 T745_VCLOCK=1 VILLAGE_NPC_CAP=Infinity SBC_HOOK=1
export NODE_OPTIONS="--require $out/clear-observe.js --require $T1977_ROOT/scripts/server-baseline-check.js"
node -e "const assert=require('assert'),s=require('./계측/T1977_2026-12-14/400-summary.json');assert(!s.stopRequired);const p=require('./계측/T1977_2026-12-14/off-main-summary.json');assert(!p.sideOutsidePopDry.length&&p.economicSameDays===60&&p.eightSame&&p.runHashSame);"
arm(){
 local label="$1" tag="$2" flag="$3" mode="$4"
 if test "$mode" = cold; then
  T1704_CLEAR_ONCE="$flag" python3 "$out/run-one.py" "$label" 1790 -- node scripts/t1308-long-run.js 60 1020 --cuts 32 --dir "/workspace/scratch/t1977/$label" --tag "$tag"
 else
  T1704_CLEAR_ONCE="$flag" python3 "$out/run-one.py" "$label" 1790 -- node scripts/t1308-long-run.js 60 1020 --every 60 --dir "/workspace/scratch/t1977/$label" --tag "$tag"
 fi
}
arm off60-cold off 0 cold &
off_pid=$!
arm on60-warm on 1 warm &
on_pid=$!
set +e
wait "$off_pid"; off_rc=$?
wait "$on_pid"; warm_rc=$?
set -e
test "$off_rc" = 0 && test "$warm_rc" = 0
python3 "$out/archive-board.py" off60-cold
python3 "$out/archive-board.py" on60-warm
arm on60-cold on 1 cold
node "$out/audit-pair.js" merged60 off60-cold merged off off-resume-summary
node "$out/audit-pair.js" on60-warm on60-cold on on on-resume-summary
python3 "$out/archive-board.py" on60-cold
echo done > "$out/resume60.done"
