#!/bin/bash
# T1753 — K 가 "지금 그 일을 하는 사람"을 읽으면(T1753_K_NOW) · 랩 판. 판은 /tmp/t1753.
#   bash run.sh <팔 r|f> <갈래 shadow|now|winterk> <시드>          부팅에서 켬 · 800날
#   bash run.sh settled <시드>                                    뜬 세계(T1735 의 ⓕ 날 800 저장본) → ⓡ + T1753_K_NOW=1 · 365날(T1420_ALLOW_STALE=1 — 코드 지문이 계측 줄만큼 다름)
#   TAG=<이름> [WT=<옛 트리>] [KENV=…] bash run.sh fp200 <시드>      끔 = 종전 지문(ⓡ 200날)
#   ⓕ = T1297_BIRTH_FOOD=1 T1306_BIRTH_GRADE=1 T1452_SHADOW=1 · ⓡ = ⓕ + T1152_MARKET=1 T1152_ONLY=cal T1152_POOL=1 T1545_JOB_SCALE=1 T1725_WOOD_NEED=1
cd ${WT:-/home/user/Mini}; D=/tmp/t1753; H=/home/user/Mini/계측/T1753_2026-12-07
F="T1297_BIRTH_FOOD=1 T1306_BIRTH_GRADE=1 T1452_SHADOW=1"; RR="T1152_MARKET=1 T1152_ONLY=cal T1152_POOL=1 T1545_JOB_SCALE=1 T1725_WOOD_NEED=1"
if [ $1 = fp200 ]; then s=$2; env $F $RR $KENV T1420_EQ=1 T1420_FP=$D/fp200-$TAG-$s.json LAB_SEEDCACHE=$D/seedcache-$s.json node --max-old-space-size=5000 scripts/t17-metrics.js 200 $s > $D/fp200-$TAG-$s.log 2>&1; echo $? > $D/fp200-$TAG-$s.rc; exit; fi
if [ $1 = settled ]; then s=$2; n=settled-now-$s
  env $F $RR T1753_K_NOW=1 T1420_EQ=1 T1420_ALLOW_STALE=1 T1420_LOAD=/tmp/t1735/lab-hanbando-$s-d800.v8.gz LAB_SEEDCACHE=$D/seedcache-$s.json T1719_OBS_OUT=$D/$n.obs.json T17_JSON=$D/$n.t17.json \
    node --max-old-space-size=6000 -r $H/t1719-observe.cjs scripts/t17-metrics.js 365 $s > $D/$n.log 2>&1; echo $? > $D/$n.rc; exit; fi
a=$1; g=$2; s=$3; n=$a-$g-$s; X=""; [ $a = r ] && X="$RR"
case $g in shadow) K="T1753_K_NOW=shadow";; now) K="T1753_K_NOW=1";; winterk) K="T1149_WINTER=k";; esac
env $F $X $K LAB_SEEDCACHE=$D/seedcache-$s.json T1719_OBS_OUT=$D/$n.obs.json T17_JSON=$D/$n.t17.json \
  node --max-old-space-size=5000 -r $H/t1719-observe.cjs scripts/t17-metrics.js 800 $s > $D/$n.log 2>&1; echo $? > $D/$n.rc
