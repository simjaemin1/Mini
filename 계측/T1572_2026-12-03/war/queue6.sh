#!/usr/bin/env bash
# 날 경계 끊기 41(T1308 길 그대로) — cF8(틱 308)과 한 틱 차이. 틱 끊기가 날 경계 끊기와 갈리는지
H=$(cd "$(dirname "$0")" && pwd); W="ENABLE_BANDITS=0 WAR_FIXTURE=assault WAR_FIXTURE_DAY=40 T1548_FIX_ONCE=1"
bash $H/job.sh cD41 70 41 - $W
echo done > ${T1572_OUT:-/tmp/t1572-out}/q6.done
