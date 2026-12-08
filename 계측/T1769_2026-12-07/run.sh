#!/bin/bash
# T1769 — 묶음 ⓚ(T1769_K_FOOD_MARG=1 T1769_BIRTH_IN_K=1) 랩 판. 판은 /tmp/t1769.
#   bash run.sh <r|f> <k|base> <시드>   800날 · k = 묶음 ⓚ · base = 손잡이 끔
#   TAG=<이름> [WT=<옛 트리>] bash run.sh fp200 <시드>   ⓡ 200날 끔 지문
cd ${WT:-/home/user/Mini}; D=/tmp/t1769; H=/home/user/Mini/계측/T1769_2026-12-07; C=/tmp/t1759
F="T1297_BIRTH_FOOD=1 T1306_BIRTH_GRADE=1 T1452_SHADOW=1"; RR="T1152_MARKET=1 T1152_ONLY=cal T1152_POOL=1 T1545_JOB_SCALE=1 T1725_WOOD_NEED=1"
OBS="-r $H/t1719-observe.cjs"; KK="T1769_K_FOOD_MARG=1 T1769_BIRTH_IN_K=1"
case $1 in
fp200) s=$2; env $F $RR T1420_EQ=1 T1420_FP=$D/fp200-$TAG-$s.json LAB_SEEDCACHE=$C/seedcache-$s.json node --max-old-space-size=5000 scripts/t17-metrics.js 200 $s > $D/fp200-$TAG-$s.log 2>&1; echo $? > $D/fp200-$TAG-$s.rc ;;
*) a=$1; k=$2; s=$3; X=""; [ $a = r ] && X="$RR"; K=""; [ $k = k ] && K="$KK"; n=$a-$k-$s
  env $F $X $K LAB_SEEDCACHE=$C/seedcache-$s.json T1719_OBS_OUT=$D/$n.obs.json node --max-old-space-size=5000 $OBS scripts/t17-metrics.js 800 $s > $D/$n.log 2>&1; echo $? > $D/$n.rc ;;
esac
echo "$(date +%H:%M) $*" >> $D/done.txt
