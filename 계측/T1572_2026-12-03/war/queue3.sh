#!/usr/bin/env bash
# 대조 판 — 같은 틱 꼴 자리(세계 날 D · 그 날 안 프레임 2)에서 끊되 교전이 없는 날(45 · 전쟁 몸 0) / 날 경계 끊기(T1308 그대로 · 40)
H=$(cd "$(dirname "$0")" && pwd); W="ENABLE_BANDITS=0 WAR_FIXTURE=assault WAR_FIXTURE_DAY=40 T1548_FIX_ONCE=1"
O=${T1572_OUT:-/tmp/t1572-out}
while [ ! -f $O/q2.done ]; do sleep 5; done
bash $H/job.sh cM45 70 60 phase:45:2 $W
bash $H/job.sh cD40 70 40 - $W
echo done > $O/q3.done
