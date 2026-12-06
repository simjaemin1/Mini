#!/bin/bash
cd /home/user/bg
export LAB_SEEDCACHE=/tmp/t1625pan/seedcache.json
run(){ arm=$1; seed=$2; shift 2; env "$@" T1719_OBS_OUT=/tmp/t1719/$arm-$seed.json node -r ./scripts/t1719-observe.cjs scripts/t17-metrics.js 800 $seed > /tmp/t1719/$arm-$seed.out 2>&1; echo "$arm-$seed done $?" >> /tmp/t1719/done.txt; }
A="T1297_BIRTH_FOOD=1 T1306_BIRTH_GRADE=1"
run a 1020 $A & run a 7 $A & wait
run b 1020 $A T1641_LEAVE_MBMC=1 & run b 7 $A T1641_LEAVE_MBMC=1 & wait
