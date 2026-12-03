#!/usr/bin/env bash
# 갈린 칸 원값 판 — 같은 두 판(안 끈 · 날 경계 끊기 40)에 T1572_SHEL=1(읽기만)
H=$(cd "$(dirname "$0")" && pwd); W="ENABLE_BANDITS=0 WAR_FIXTURE=assault WAR_FIXTURE_DAY=40 T1548_FIX_ONCE=1"
bash $H/job.sh uWs 63 - - $W T1572_SHEL=1 &
bash $H/job.sh cD40s 63 40 - $W T1572_SHEL=1
wait
echo done > ${T1572_OUT:-/tmp/t1572-out}/q7.done
