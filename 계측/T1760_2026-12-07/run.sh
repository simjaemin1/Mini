#!/bin/bash
# T1760 — 계측 전용 T1760_MOD_IN_K(건강 · 행복 · 위신 항 양수 합 × K 여유) · 모두 T1759_K_FOOD_NOW=1 위 · 랩 판. 판은 /tmp/t1760.
#   bash run.sh <팔 r|f> <시드>              부팅 800날 · T1759 켬 + T1760 켬
#   bash run.sh settled <시드> <저장본>       ⓕ 날 800 저장본 → ⓡ + T1759 + T1760 · 365날(ALLOW_STALE — 저장본은 앞 코드)
#   TAG=<이름> [WT=<옛 트리>] bash run.sh fp200 <시드>   ⓡ 200날 끔 지문
cd ${WT:-/home/user/Mini}; D=/tmp/t1760; H=/home/user/Mini/계측/T1760_2026-12-07; C=/tmp/t1759
F="T1297_BIRTH_FOOD=1 T1306_BIRTH_GRADE=1 T1452_SHADOW=1"; RR="T1152_MARKET=1 T1152_ONLY=cal T1152_POOL=1 T1545_JOB_SCALE=1 T1725_WOOD_NEED=1"; ON="T1759_K_FOOD_NOW=1 T1760_MOD_IN_K=1"
OBS="-r $H/t1719-observe.cjs"
case $1 in
fp200) s=$2; env $F $RR T1420_EQ=1 T1420_FP=$D/fp200-$TAG-$s.json LAB_SEEDCACHE=$C/seedcache-$s.json node --max-old-space-size=5000 scripts/t17-metrics.js 200 $s > $D/fp200-$TAG-$s.log 2>&1; echo $? > $D/fp200-$TAG-$s.rc ;;
settled) s=$2; n=settled-$s
  env $F $RR $ON T1420_EQ=1 T1420_ALLOW_STALE=1 T1420_LOAD=$3 LAB_SEEDCACHE=$C/seedcache-$s.json T1719_OBS_OUT=$D/$n.obs.json node --max-old-space-size=6000 $OBS scripts/t17-metrics.js 365 $s > $D/$n.log 2>&1; echo $? > $D/$n.rc ;;
*) a=$1; s=$2; X=""; [ $a = r ] && X="$RR"; n=$a-mod-$s
  env $F $X $ON LAB_SEEDCACHE=$C/seedcache-$s.json T1719_OBS_OUT=$D/$n.obs.json node --max-old-space-size=5000 $OBS scripts/t17-metrics.js 800 $s > $D/$n.log 2>&1; echo $? > $D/$n.rc ;;
esac
echo "$(date +%H:%M) $*" >> $D/done.txt
