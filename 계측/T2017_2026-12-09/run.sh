#!/bin/bash
# 사용: run.sh <팔 canon|on|fake> <시드>
arm=$1; seed=$2; cd /tmp/t1974/flip
export T1999_OBS_OUT=/tmp/t2017/t04-$arm T2017_OUT=/tmp/t2017/obs-$arm
export NODE_OPTIONS="--require /tmp/t2004/obs.cjs --require ${T2017_OBS:-/tmp/t2017/obs.cjs}"
[ "$arm" = on ] && export T2017_PULL_STOCK=1
[ "$arm" = fake ] && export T2004_FAKE=rice
node scripts/server-baseline-check.js 계측/서버기준선_2026-12-09_dry.json --vclock --plan $seed:400 --par 1 > /tmp/t2017/$arm-$seed.txt 2>&1
echo "rc=$?" >> /tmp/t2017/$arm-$seed.txt
