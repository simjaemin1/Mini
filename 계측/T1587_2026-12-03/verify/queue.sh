#!/usr/bin/env bash
# T1587 검증 판 — 고친 트리. 2개씩. 결과 /tmp/t1587-v
export T1572_OUT=/tmp/t1587-v; O=$T1572_OUT
H=/home/claude/durango-mini/계측/T1572_2026-12-03/war; cd /home/claude/durango-mini
W="ENABLE_BANDITS=0 WAR_FIXTURE=assault WAR_FIXTURE_DAY=40 T1548_FIX_ONCE=1"
bash $H/job.sh u 66 - - $W &
bash $H/job.sh d45 66 45 - $W &
wait
bash $H/job.sh m45f1 66 60 phase:45:1 $W &
bash $H/job.sh m45f4 66 60 phase:45:4 $W &
wait
bash $H/job.sh m45f6 66 60 phase:45:6 $W &
bash $H/job.sh uI 66 - - $W VILLAGE_NPC_CAP=Infinity &
wait
bash $H/job.sh d45I 66 45 - $W VILLAGE_NPC_CAP=Infinity
echo done > $O/q.done
