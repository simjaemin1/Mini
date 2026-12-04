#!/bin/bash
set -u
cd /workspace/Mini-T1531 || exit 2
export PATH=/workspace/scratch/node-v22.23.4-linux-x64/bin:$PATH
export T1572_OUT=/workspace/scratch/t1608-exit-book-final T1608_KEEP_CHECKPOINT=1
export T1608_HOOK=/workspace/Mini-T1531/계측/T1608_2026-12-04/midcut-resume-hook.js
mkdir -p "$T1572_OUT"
runner=/workspace/scratch/t1608-frozen-runners/exit-book-job.sh
[ ! -e "$runner" ] || exit 91
cp 계측/T1608_2026-12-04/job.sh "$runner";chmod a-w "$runner"
sha256sum "$runner" > "$T1572_OUT/runner.sha256"
date -u +%FT%TZ > "$T1572_OUT/started"
git rev-parse HEAD > "$T1572_OUT/source-commit"
sha256sum server/villages.js server/zone.js server/bandits.js server/war-snapshot-host.js server/village-site-rows.js server/zone-local-db.js > "$T1572_OUT/source-start.sha256"
timeout -k 5 1790 bash "$runner" u 66 - - ENABLE_BANDITS=0 WAR_FIXTURE=assault WAR_FIXTURE_DAY=40 T1548_FIX_ONCE=1 VILLAGE_NPC_CAP=Infinity & a=$!
timeout -k 5 1790 bash "$runner" d45 66 45 - ENABLE_BANDITS=0 WAR_FIXTURE=assault WAR_FIXTURE_DAY=40 T1548_FIX_ONCE=1 VILLAGE_NPC_CAP=Infinity & b=$!
wait "$a";ra=$?;wait "$b";rb=$?
printf 'u=%s\nd45=%s\n' "$ra" "$rb" > "$T1572_OUT/pair.done";date -u +%FT%TZ >> "$T1572_OUT/pair.done"
sha256sum server/villages.js server/zone.js server/bandits.js server/war-snapshot-host.js server/village-site-rows.js server/zone-local-db.js > "$T1572_OUT/source-end.sha256"
