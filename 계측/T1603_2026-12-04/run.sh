#!/bin/bash
# T1603 사람 20 판 — 가상 시계 5날 · 시드 1020 · 존 안 봇(scripts/t1603-vbots.cjs). 쓰는 법: bash run.sh r1 | r2   (r1 = offA ‖ on3 · r2 = offB ‖ on4)
R=/home/claude/durango-mini; O=/tmp/t1603; mkdir -p $O; L=$O/log.txt; D=${DAYS:-5}; cd $R
job() { local n=$1 port=$2; shift 2
  echo "start $n $(date -u +%T)" >> $L
  env "$@" T1278_ROOT=$R T1294_SEED=1020 T577_PORT_BASE=$port T1294_PRELOAD=$R/scripts/t1603-vbots.cjs T1603_BOTS=20 T1603_OUT=$O/$n-b node scripts/t1294/run.cjs $O/$n $D > $O/$n.out 2>&1
  echo "done $n rc=$? $(date -u +%T)" >> $L; }
case $1 in
  r1) ( job offA 48600 X=1 ) & ( job on3 48700 T1498_AWAKE=3 ) & wait; touch $O/done-r1 ;;
  r2) ( job offB 48800 X=1 ) & ( job on4 48900 T1498_AWAKE=4 ) & wait; touch $O/done-r2 ;;
  p1) ( job offP 49000 X=1 ) & ( job on3P 49100 T1498_AWAKE=3 ) & wait; touch $O/done-p1 ;;
  p2) ( job offQ 49200 X=1 ) & ( job on4P 49300 T1498_AWAKE=4 ) & wait; touch $O/done-p2 ;;
esac
