#!/bin/bash
# 사용: run.sh <팔 canon|on|fake> <시드>
arm=$1; seed=$2; cd /tmp/t1974/flip
export T1999_OBS_OUT=/tmp/t2004/obs-$arm T1999_SW_OUT=/tmp/t2004/sw-$arm
export NODE_OPTIONS="--require /tmp/t2004/obs.cjs --require /tmp/t2004/sw.cjs"
[ "$arm" = on ] && export T2004_HOUSE_WOOD=1
[ "$arm" = fake ] && export T2004_FAKE=rice
node scripts/server-baseline-check.js 계측/서버기준선_2026-12-09_road.json --vclock --plan $seed:400 --par 1 > /tmp/t2004/$arm-$seed.txt 2>&1
echo "rc=$?" >> /tmp/t2004/$arm-$seed.txt
