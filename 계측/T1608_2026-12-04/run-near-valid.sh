#!/bin/bash
set -u
cd /workspace/Mini-T1531 || exit 2
export PATH=/workspace/scratch/node-v22.23.4-linux-x64/bin:$PATH
export T1572_OUT=/workspace/scratch/t1608-near-valid T1608_KEEP_CHECKPOINT=0
export T1608_HOOK=/workspace/Mini-T1531/계측/T1608_2026-12-04/near-valid-hook.js
timeout -k 5 1790 bash 계측/T1608_2026-12-04/job.sh u46 46 - - ENABLE_BANDITS=0 WAR_FIXTURE=assault WAR_FIXTURE_DAY=40 T1548_FIX_ONCE=1 VILLAGE_NPC_CAP=Infinity & a=$!
timeout -k 5 1790 bash 계측/T1608_2026-12-04/job.sh fight46 46 40 fight ENABLE_BANDITS=0 WAR_FIXTURE=assault WAR_FIXTURE_DAY=40 T1548_FIX_ONCE=1 VILLAGE_NPC_CAP=Infinity & b=$!
wait "$a"; ra=$?; wait "$b"; rb=$?
printf 'u46=%s\nfight46=%s\n' "$ra" "$rb" > "$T1572_OUT/pair.done"
date -u +%FT%TZ >> "$T1572_OUT/pair.done"
