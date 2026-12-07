#!/bin/bash
# T1759 — 켬 후보 T1759_K_FOOD_NOW(끔 기본) · 랩 판. 판은 /tmp/t1759.
#   bash run.sh <팔 r|f> <off|on> <시드>             부팅에서 · 800날
#   bash run.sh save <시드>                          ⓕ 800날 · 날 800 저장(뜬 세계)
#   bash run.sh settled <off|on> <시드>              날 800 ⓕ 저장본 → ⓡ(± 손잡이) · 365날
#   TAG=<이름> [WT=<옛 트리>] [KENV=…] bash run.sh fp200 <시드>   ⓡ 200날 지문
#   ⓕ = T1297_BIRTH_FOOD=1 T1306_BIRTH_GRADE=1 T1452_SHADOW=1 · ⓡ = ⓕ + T1152_MARKET=1 T1152_ONLY=cal T1152_POOL=1 T1545_JOB_SCALE=1 T1725_WOOD_NEED=1
cd ${WT:-/home/user/Mini}; D=/tmp/t1759; H=/home/user/Mini/계측/T1759_2026-12-07
F="T1297_BIRTH_FOOD=1 T1306_BIRTH_GRADE=1 T1452_SHADOW=1"; RR="T1152_MARKET=1 T1152_ONLY=cal T1152_POOL=1 T1545_JOB_SCALE=1 T1725_WOOD_NEED=1"
OBS="-r $H/t1719-observe.cjs"
case $1 in
fp200) s=$2; env $F $RR $KENV T1420_EQ=1 T1420_FP=$D/fp200-$TAG-$s.json LAB_SEEDCACHE=$D/seedcache-$s.json node --max-old-space-size=5000 scripts/t17-metrics.js 200 $s > $D/fp200-$TAG-$s.log 2>&1; echo $? > $D/fp200-$TAG-$s.rc ;;
save) s=$2; env $F T1420_EQ=1 T1420_SAVE_AT=800 T1420_SAVE_DIR=$D LAB_SEEDCACHE=$D/seedcache-$s.json T1719_OBS_OUT=$D/f-off-$s.obs.json node --max-old-space-size=5000 $OBS scripts/t17-metrics.js 800 $s > $D/save-$s.log 2>&1; echo $? > $D/save-$s.rc ;;
settled) k=$2; s=$3; K=""; [ $k = on ] && K="T1759_K_FOOD_NOW=1"; n=settled-$k-$s
  env $F $RR $K T1420_EQ=1 T1420_LOAD=$D/lab-hanbando-$s-d800.v8.gz LAB_SEEDCACHE=$D/seedcache-$s.json T1719_OBS_OUT=$D/$n.obs.json node --max-old-space-size=6000 $OBS scripts/t17-metrics.js 365 $s > $D/$n.log 2>&1; echo $? > $D/$n.rc ;;
*) a=$1; k=$2; s=$3; X=""; [ $a = r ] && X="$RR"; K=""; [ $k = on ] && K="T1759_K_FOOD_NOW=1"; n=$a-$k-$s
  env $F $X $K LAB_SEEDCACHE=$D/seedcache-$s.json T1719_OBS_OUT=$D/$n.obs.json node --max-old-space-size=5000 $OBS scripts/t17-metrics.js 800 $s > $D/$n.log 2>&1; echo $? > $D/$n.rc ;;
esac
