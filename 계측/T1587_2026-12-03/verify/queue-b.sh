#!/usr/bin/env bash
# 두 번째 고침(daad26e9) 뒤 재측정. 결과 /tmp/t1587-v
export T1572_OUT=/tmp/t1587-v; O=$T1572_OUT
H=/home/claude/durango-mini/계측/T1572_2026-12-03/war; cd /home/claude/durango-mini
W="ENABLE_BANDITS=0 WAR_FIXTURE=assault WAR_FIXTURE_DAY=40 T1548_FIX_ONCE=1"
bash $H/job.sh d45b 66 45 - $W &
bash $H/job.sh m45f1b 66 60 phase:45:1 $W &
wait
bash $H/job.sh m45f4b 66 60 phase:45:4 $W &
bash $H/job.sh m45f6b 66 60 phase:45:6 $W &
wait
bash $H/job.sh d45Ib 66 45 - $W VILLAGE_NPC_CAP=Infinity
echo done > $O/qb.done
