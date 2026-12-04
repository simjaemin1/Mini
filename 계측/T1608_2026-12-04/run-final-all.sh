#!/bin/bash
cd /workspace/Mini-T1531 || exit 2
export PATH=/workspace/scratch/node-v22.23.4-linux-x64/bin:$PATH T1572_OUT=/workspace/scratch/t1608-final-all
mkdir -p "$T1572_OUT"
{ date -u +%FT%TZ; node --version; sha256sum server/villages.js server/zone.js server/zone-local-db.js server/village-site-rows.js; } > "$T1572_OUT/source-start.txt"
timeout -k 5 1790 bash 계측/T1608_2026-12-04/job.sh u 66 - - ENABLE_BANDITS=0 WAR_FIXTURE=assault WAR_FIXTURE_DAY=40 T1548_FIX_ONCE=1 VILLAGE_NPC_CAP=Infinity & a=$!
timeout -k 5 1790 bash 계측/T1608_2026-12-04/job.sh d45 66 45 - ENABLE_BANDITS=0 WAR_FIXTURE=assault WAR_FIXTURE_DAY=40 T1548_FIX_ONCE=1 VILLAGE_NPC_CAP=Infinity & b=$!
wait "$a"; ra=$?; wait "$b"; rb=$?
printf 'u_rc=%s\nd45_rc=%s\n' "$ra" "$rb" > "$T1572_OUT/pair.done"
{ date -u +%FT%TZ; sha256sum server/villages.js server/zone.js server/zone-local-db.js server/village-site-rows.js; } > "$T1572_OUT/source-end.txt"
