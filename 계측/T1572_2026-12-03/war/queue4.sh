#!/usr/bin/env bash
# 갈린 칸의 마을 · 필드를 찾는 덤프 판(같은 판 · T1548_DUMP=46,59,60 — 읽기만) + 대조 하나 더(교전 없는 날 50 · 같은 날 안 자리)
H=$(cd "$(dirname "$0")" && pwd); W="ENABLE_BANDITS=0 WAR_FIXTURE=assault WAR_FIXTURE_DAY=40 T1548_FIX_ONCE=1"
O=${T1572_OUT:-/tmp/t1572-out}
while [ ! -f $O/q3.done ]; do sleep 5; done
bash $H/job.sh uWd 70 - - $W T1548_DUMP=46,59,60
bash $H/job.sh cF0d 70 60 fight $W T1572_SKIP=0 T1548_DUMP=46,59,60
bash $H/job.sh cM45d 70 60 phase:45:2 $W T1548_DUMP=46,59,60
bash $H/job.sh cM50 70 60 phase:50:2 $W
echo done > $O/q4.done
