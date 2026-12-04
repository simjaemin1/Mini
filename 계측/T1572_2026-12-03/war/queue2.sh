#!/usr/bin/env bash
# 교전 중 끊은 판 둘(첫 교전 틱 · 교전 한가운데) — 안 끈 판 uW 가 끝난 뒤. 끊는 날 이름 60 = 러너 `--cuts` 자리표(우리 훅이 먼저 끊는다)
H=$(cd "$(dirname "$0")" && pwd); W="ENABLE_BANDITS=0 WAR_FIXTURE=assault WAR_FIXTURE_DAY=40 T1548_FIX_ONCE=1"
O=${T1572_OUT:-/tmp/t1572-out}
while [ ! -f $O/q1.done ]; do sleep 5; done
bash $H/job.sh cF0 70 60 fight $W T1572_SKIP=0
bash $H/job.sh cF8 70 60 fight $W T1572_SKIP=8
echo done > $O/q2.done
