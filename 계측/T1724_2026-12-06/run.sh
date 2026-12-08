#!/bin/bash
cd /home/user/bg
export LAB_SEEDCACHE=/tmp/t1625pan/seedcache.json
mkdir -p /tmp/t1724
run(){ arm=$1; seed=$2; shift 2; env "$@" T1719_OBS_OUT=/tmp/t1724/$arm${DAYS:+-$DAYS}-$seed.json node -r ./scripts/t1719-observe.cjs scripts/t17-metrics.js ${DAYS:-800} $seed > /tmp/t1724/$arm${DAYS:+-$DAYS}-$seed.out 2>&1; echo "$arm-$seed done $?" >> /tmp/t1724/done.txt; }
A="T1297_BIRTH_FOOD=1 T1306_BIRTH_GRADE=1"
C="$A T1545_JOB_SCALE=1 T1152_MARKET=1 T1152_ONLY=cal T1152_POOL=1"
run a 1020 $A & run a 7 $A & wait
run c 1020 $C & run c 7 $C & wait
# Cs(S5 가지 코드 · origin/batch/birth-scale-1203 0f2085c6f 를 worktree 로 · 관찰기 파일만 복사):
#   cd <worktree> && env $C T1719_OBS_OUT=/tmp/t1724/cs-1200-<시드>.json node -r ./scripts/t1719-observe.cjs scripts/t17-metrics.js 1200 <시드>
