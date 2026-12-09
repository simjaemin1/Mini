#!/bin/bash
# ① 뜨기(A 800날 · 날 800 저장):
#   T1297_BIRTH_FOOD=1 T1306_BIRTH_GRADE=1 T1420_EQ=1 T1420_SAVE_AT=800 T1420_SAVE_DIR=/tmp/t1733 T1719_OBS_OUT=/tmp/t1733/a800-<시드>.json node -r ./scripts/t1719-observe.cjs scripts/t17-metrics.js 800 <시드>
# ② 대조(A 이어 400날) · ③ 켜기(이어 800날) — 아래(Cs 는 S5 가지 0f2085c6f worktree · T1420_ALLOW_STALE=1):
export LAB_SEEDCACHE=/tmp/t1625pan/seedcache.json
A="T1297_BIRTH_FOOD=1 T1306_BIRTH_GRADE=1"
C="$A T1545_JOB_SCALE=1 T1152_MARKET=1 T1152_ONLY=cal T1152_POOL=1"
run(){ dir=$1; arm=$2; s=$3; shift 3; (cd $dir && env "$@" T1420_EQ=1 T1420_ALLOW_STALE=1 T1420_LOAD=/tmp/t1733/lab-hanbando-$s-d800.v8.gz T1719_OBS_OUT=/tmp/t1733/$arm-$s.json node -r ./scripts/t1719-observe.cjs scripts/t17-metrics.js 800 $s > /tmp/t1733/$arm-$s.out 2>&1; echo "$arm-$s $?" >> /tmp/t1733/done.txt); }
run /home/user/bg aa 1020 $A & run /home/user/bg aa 7 $A & run /home/user/bg cm 1020 $C & wait
run /home/user/bg cm 7 $C & run /home/user/s5wt cs 1020 $C & run /home/user/s5wt cs 7 $C & wait
