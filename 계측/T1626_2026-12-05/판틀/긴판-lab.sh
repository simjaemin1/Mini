#!/bin/bash
# T1626 긴 판 랩 하나 — 사용: bash 긴판-lab.sh <0|2> <시드> [날수=800] [VEIN=날:번호:주석]  (0=끔 · 2=켬 ㉯)
ARM=$1; SEED=$2; DAYS=${3:-800}; D=/tmp/t1626long; mkdir -p $D; cd /home/user/Mini
export LAB_SEEDCACHE=/tmp/t1625pan/seedcache.json T1625_OBS_OUT=$D/lab-a$ARM-$SEED.json
[ -n "$4" ] && export T1625_OBS_VEIN=$4
[ "$ARM" != 0 ] && export T1625_KNOWN_WORLD=$ARM
T0=$(date +%s)
node -r ./scripts/t1626-long-observe.cjs scripts/t17-metrics.js $DAYS $SEED > $D/lab-a$ARM-$SEED.txt 2>&1; rc=$?
echo "$(date -u +%FT%TZ) lab-a$ARM-$SEED rc=$rc $(( $(date +%s)-T0 ))s" >> $D/done.txt
