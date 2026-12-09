#!/bin/bash
set -eu
cd /workspace/Mini-T1531
export PATH=/workspace/scratch/node-v22.23.4-linux-x64/bin:$PATH
out=/workspace/Mini-T1531/계측/T1911_2026-12-09
export T400_BUILD_ACT=0 VILLAGE_CARAVAN_MAX=0 T745_VCLOCK=1 VILLAGE_NPC_CAP=Infinity SBC_HOOK=1 T1704_CLEAR_ONCE=0
arm(){
 local label="$1" task_root="$2" tag="$3"
 T1911_ROOT="$task_root" NODE_OPTIONS="--require $out/clear-observe.js --require $task_root/scripts/server-baseline-check.js" python3 "$out/run-one.py" "$label" 1790 -- node "$task_root/scripts/t1308-long-run.js" 60 1020 --every 60 --dir "/workspace/scratch/t1911/$label" --tag "$tag"
}
arm main60 /workspace/Mini-T1911-main main &
pair_main=$!
arm merged60 /workspace/Mini-T1531 merged &
pair_merged=$!
set +e
wait "$pair_main"; main_rc=$?
wait "$pair_merged"; merged_rc=$?
echo "main=$main_rc merged=$merged_rc" > "$out/pair60.done"
test "$main_rc" = 0 && test "$merged_rc" = 0
