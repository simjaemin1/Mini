#!/bin/bash
# T1625 할 일 7 랩 판 하나 — 사용: bash lab.sh <off|on> <꼬리표> [날수=200] [VEIN=날:번호:주석]
DOOR=$1; TAG=$2; DAYS=${3:-200}; D=/tmp/t1625pan; cd /home/user/Mini
export LAB_SEEDCACHE=$D/seedcache.json T1625_OBS_OUT=$D/lab-$DOOR-$TAG.json
[ -n "$4" ] && export T1625_OBS_VEIN=$4
[ "$DOOR" = on ] && export T1625_KNOWN_WORLD=1
T0=$(date +%s)
node -r ./scripts/t1625-pan-observe.cjs scripts/t17-metrics.js $DAYS 1020 > $D/lab-$DOOR-$TAG.txt 2>&1; rc=$?
echo "$(date -u +%FT%TZ) lab-$DOOR-$TAG rc=$rc $(( $(date +%s)-T0 ))s" >> $D/done.txt
