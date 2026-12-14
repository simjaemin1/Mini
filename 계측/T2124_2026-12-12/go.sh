#!/bin/bash
# 사용: go.sh <off|on> <시드>  — 800날 · 100날 마디(t1308) · 정본 판틀 조건(서버 기준선 cond + 가상 시계) · T2064 go.sh 꼴
arm=$1; seed=${2:-1020}; D=/home/user/t2124/$arm-$seed; mkdir -p $D
cd /home/user/Mini
export T745_VCLOCK=1 VILLAGE_CARAVAN_MAX=0 T400_BUILD_ACT=0 T699_ROUTE_CACHE=/tmp/durango-route-cache T2124_OUT=$D/obs NODE_OPTIONS="--require /home/user/Mini/계측/T2124_2026-12-12/obs124.cjs"
[ $arm = on ] && export T2093_SUBSIST_NO_FOOD=1 T2112_SUBSIST_NO_DUP=1
if [ -f $D/progress.json ]; then node scripts/t1308-long-run.js --resume $D >> $D/run.out 2>&1; else node scripts/t1308-long-run.js 800 $seed --every 100 --dir $D --tag $arm > $D/run.out 2>&1; fi
echo "rc=$?" >> $D/run.out
