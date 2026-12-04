#!/bin/bash
set -u
cd /workspace/Mini-T1531 || exit 2
export PATH=/workspace/scratch/node-v22.23.4-linux-x64/bin:$PATH
export T1572_OUT=/workspace/scratch/t1608-corner-final T1608_KEEP_CHECKPOINT=0
export T1608_HOOK=/workspace/Mini-T1531/계측/T1608_2026-12-04/midcut-resume-hook.js
date -u +%FT%TZ > "$T1572_OUT/travel-final.started"
sha256sum server/villages.js server/zone.js server/bandits.js server/war-snapshot-host.js > "$T1572_OUT/travel-source-start.sha256"
timeout -k 5 1790 bash 계측/T1608_2026-12-04/job.sh bandit 66 60 bandit ENABLE_BANDITS=1 VILLAGE_CARAVAN_MAX=2 WAR_FIXTURE= T1548_FIX_ONCE=0 VILLAGE_NPC_CAP=Infinity & a=$!
timeout -k 5 1790 bash 계측/T1608_2026-12-04/job.sh uTC 66 - - ENABLE_BANDITS=1 VILLAGE_CARAVAN_MAX=2 WAR_FIXTURE= T1548_FIX_ONCE=0 VILLAGE_NPC_CAP=Infinity & b=$!
wait "$a"; ra=$?; wait "$b"; rb=$?
printf 'bandit=%s\nuTC=%s\n' "$ra" "$rb" > "$T1572_OUT/travel-final.done"
date -u +%FT%TZ >> "$T1572_OUT/travel-final.done"
sha256sum server/villages.js server/zone.js server/bandits.js server/war-snapshot-host.js > "$T1572_OUT/travel-source-end.sha256"
