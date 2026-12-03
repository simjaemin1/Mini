#!/usr/bin/env bash
# 쉼터 귀 두 판(안 끈 · 날 경계 끊기 40) — 62날까지
H=$(cd "$(dirname "$0")" && pwd); W="ENABLE_BANDITS=0 WAR_FIXTURE=assault WAR_FIXTURE_DAY=40 T1548_FIX_ONCE=1"
export T1572_OUT=/tmp/t1572-sh2
bash $H/job.sh uWe 62 - - $W &
bash $H/job.sh cD40e 62 40 - $W
wait
echo done > $T1572_OUT/q.done
