#!/bin/bash
cd /workspace/Mini-T1531 || exit 2
export PATH=/workspace/scratch/node-v22.23.4-linux-x64/bin:$PATH
export T1572_OUT=/workspace/scratch/t1608-diag2
mkdir -p "$T1572_OUT"
date -u +%FT%TZ > "$T1572_OUT/start"
timeout -k 5 1790 bash 계측/T1608_2026-12-04/job.sh u 50 - - ENABLE_BANDITS=0 WAR_FIXTURE=assault WAR_FIXTURE_DAY=40 T1548_FIX_ONCE=1 VILLAGE_NPC_CAP=Infinity &
a=$!
timeout -k 5 1790 bash 계측/T1608_2026-12-04/job.sh d45 50 45 - ENABLE_BANDITS=0 WAR_FIXTURE=assault WAR_FIXTURE_DAY=40 T1548_FIX_ONCE=1 VILLAGE_NPC_CAP=Infinity &
b=$!
wait "$a"; echo "u_rc=$?" > "$T1572_OUT/queue.done"
wait "$b"; echo "d45_rc=$?" >> "$T1572_OUT/queue.done"
date -u +%FT%TZ >> "$T1572_OUT/queue.done"
