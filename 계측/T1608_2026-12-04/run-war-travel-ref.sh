#!/bin/bash
set -u
cd /workspace/Mini-T1531 || exit 2
export PATH=/workspace/scratch/node-v22.23.4-linux-x64/bin:$PATH T1572_OUT=/workspace/scratch/t1608-travel
export T1608_HOOK=/workspace/Mini-T1531/계측/T1608_2026-12-04/midcut-resume-hook.js T1608_KEEP_CHECKPOINT=0
mkdir -p "$T1572_OUT"
date -u +%FT%TZ > "$T1572_OUT/start"
timeout -k 5 1790 bash 계측/T1608_2026-12-04/job.sh fight 66 60 fight ENABLE_BANDITS=0 WAR_FIXTURE=assault WAR_FIXTURE_DAY=40 T1548_FIX_ONCE=1 VILLAGE_NPC_CAP=Infinity & a=$!
timeout -k 5 1790 bash 계측/T1608_2026-12-04/job.sh uTC 66 - - ENABLE_BANDITS=1 VILLAGE_CARAVAN_MAX=2 WAR_FIXTURE= T1548_FIX_ONCE=0 VILLAGE_NPC_CAP=Infinity & b=$!
wait "$a"; ra=$?; wait "$b"; rb=$?
printf 'fight=%s\nuTC=%s\n' "$ra" "$rb" > "$T1572_OUT/ref.done"; date -u +%FT%TZ >> "$T1572_OUT/ref.done"
