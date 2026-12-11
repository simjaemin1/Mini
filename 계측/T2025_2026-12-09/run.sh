#!/bin/bash
arm=$1; seed=$2; cd /tmp/t1974/flip
export T2025_OUT=/tmp/t2025/obs-$arm T2017_OUT=/tmp/t2025/t17-$arm
export NODE_OPTIONS="--require /tmp/t2017/obs.cjs --require ${T2025_OBS:-/tmp/t2025/obs.cjs}"
node scripts/server-baseline-check.js 계측/서버기준선_2026-12-09_dry.json --vclock --plan $seed:400 --par 1 > /tmp/t2025/$arm-$seed.txt 2>&1
echo "rc=$?" >> /tmp/t2025/$arm-$seed.txt
