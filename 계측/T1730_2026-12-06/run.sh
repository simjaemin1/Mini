#!/bin/bash
export LAB_SEEDCACHE=/tmp/t1625pan/seedcache.json
A="T1297_BIRTH_FOOD=1 T1306_BIRTH_GRADE=1"
C="$A T1545_JOB_SCALE=1 T1152_MARKET=1 T1152_ONLY=cal T1152_POOL=1"
run(){ dir=$1; arm=$2; seed=$3; shift 3; (cd $dir && env "$@" T1719_OBS_OUT=/tmp/t1730/$arm-$seed.json node -r ./scripts/t1719-observe.cjs scripts/t17-metrics.js 1200 $seed > /tmp/t1730/$arm-$seed.out 2>&1; echo "$arm-$seed $?" >> /tmp/t1730/done.txt); }
run /home/user/bg a 1020 $A & run /home/user/bg a 7 $A & run /home/user/bg cm 1020 $C & wait
run /home/user/bg cm 7 $C & run /home/user/s5wt cs 1020 $C & run /home/user/s5wt cs 7 $C & wait
