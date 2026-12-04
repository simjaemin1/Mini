#!/bin/bash
set -u
cd /workspace/Mini-T1531 || exit 2
export PATH=/workspace/scratch/node-v22.23.4-linux-x64/bin:$PATH
export T1572_OUT=/workspace/scratch/t1608-corner-final T1608_KEEP_CHECKPOINT=0
export T1608_HOOK=/workspace/Mini-T1531/계측/T1608_2026-12-04/near-valid-hook.js
date -u +%FT%TZ > "$T1572_OUT/real-fight.started"
sha256sum server/villages.js server/zone.js server/bandits.js server/war-snapshot-host.js server/village-site-rows.js server/zone-local-db.js > "$T1572_OUT/real-fight-source-start.sha256"
timeout -k 5 1790 bash 계측/T1608_2026-12-04/job.sh fight-real 66 60 fight ENABLE_BANDITS=0 WAR_FIXTURE=assault WAR_FIXTURE_DAY=40 T1548_FIX_ONCE=1 VILLAGE_NPC_CAP=Infinity
rc=$?; printf 'rc=%s\n' "$rc" > "$T1572_OUT/real-fight.done";date -u +%FT%TZ >> "$T1572_OUT/real-fight.done"
sha256sum server/villages.js server/zone.js server/bandits.js server/war-snapshot-host.js server/village-site-rows.js server/zone-local-db.js > "$T1572_OUT/real-fight-source-end.sha256"
exit "$rc"
