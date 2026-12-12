#!/bin/bash
# T1626 팔 둘 랩 판 하나 — 사용: bash lab.sh <0|1|2> <꼬리표> [날수=200] [VEIN=날:번호:주석]
#   0 = 끔 · 1 = ㉮ 배경 소문 0(접점만) · 2 = ㉯ ㉮ + 이웃 사슬(T1625_KNOWN_WORLD 값 하나)
ARM=$1; TAG=$2; DAYS=${3:-200}; D=/tmp/t1626pan; mkdir -p $D; cd /home/user/Mini
export LAB_SEEDCACHE=/tmp/t1625pan/seedcache.json T1625_OBS_OUT=$D/lab-a$ARM-$TAG.json
[ -n "$4" ] && export T1625_OBS_VEIN=$4
[ "$ARM" != 0 ] && export T1625_KNOWN_WORLD=$ARM
T0=$(date +%s)
node -r ./scripts/t1625-pan-observe.cjs scripts/t17-metrics.js $DAYS 1020 > $D/lab-a$ARM-$TAG.txt 2>&1; rc=$?
echo "$(date -u +%FT%TZ) lab-a$ARM-$TAG rc=$rc $(( $(date +%s)-T0 ))s" >> $D/done.txt
