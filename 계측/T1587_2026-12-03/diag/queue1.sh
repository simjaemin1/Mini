#!/usr/bin/env bash
# T1587 — 조각 넷 표 판. job2.sh = job.sh + 읽기만 귀(probe-hook.js). 끊는날이름은 days 보다 작아야 한다(47 · 러너가 d<days 만 받는다). 2개씩.
export T1572_OUT=/tmp/t1587-a; O=$T1572_OUT
H=/home/claude/durango-mini/계측/T1587_2026-12-03/diag; cd /home/claude/durango-mini
W="ENABLE_BANDITS=0 WAR_FIXTURE=assault WAR_FIXTURE_DAY=40 T1548_FIX_ONCE=1"
bash $H/job2.sh uQ 48 - - $W T1548_DUMP=46 &
bash $H/job2.sh m45f2 48 47 phase:45:2 $W T1548_DUMP=46 &
wait
bash $H/job2.sh d45 48 45 - $W T1548_DUMP=46 &
bash $H/job2.sh m45f1 48 47 phase:45:1 $W T1548_DUMP=46 &
wait
bash $H/job2.sh m45f4 48 47 phase:45:4 $W T1548_DUMP=46 &
bash $H/job2.sh m45f6 48 47 phase:45:6 $W T1548_DUMP=46 &
wait
echo done > $O/q1.done
