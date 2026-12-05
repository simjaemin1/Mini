#!/usr/bin/env bash
# T1587 — 몸 상한(VILLAGE_NPC_CAP) 가설 대조: 같은 세계 · 상한만 제품 기본(Infinity)으로. 안 끈 판 uI · 날 경계 45 끊은 판 d45I (둘 다 47날).
export T1572_OUT=/tmp/t1587-a; O=$T1572_OUT
H=/home/claude/durango-mini/계측/T1587_2026-12-03/diag; cd /home/claude/durango-mini
W="ENABLE_BANDITS=0 WAR_FIXTURE=assault WAR_FIXTURE_DAY=40 T1548_FIX_ONCE=1 VILLAGE_NPC_CAP=Infinity"
while [ ! -f $O/q1.done ]; do sleep 5; done
bash $H/job2.sh uI 47 - - $W T1548_DUMP=46 &
bash $H/job2.sh d45I 47 45 - $W T1548_DUMP=46 &
wait
echo done > $O/q2.done
