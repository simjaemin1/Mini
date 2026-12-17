#!/bin/bash
# 사용: go.sh <canon|bundle>  — 1020 · 800날 · 100날 마디(t1308) · 정본 판틀 조건(서버 기준선 cond + 가상 시계)
arm=$1; D=/tmp/t2064/$arm; mkdir -p $D
cd /tmp/t1974/flip
export T745_VCLOCK=1 VILLAGE_CARAVAN_MAX=0 T400_BUILD_ACT=0 T699_ROUTE_CACHE=/tmp/durango-route-cache T2064_OUT=$D/obs NODE_OPTIONS="--require /tmp/t2064/obs64.cjs"
[ $arm = bundle ] && export T1545_JOB_SCALE=1 T1769_K_FOOD_MARG=1 T1769_BIRTH_IN_K=1 T1783_K_FIELD_FULL=1
if [ -f $D/progress.json ]; then node scripts/t1308-long-run.js --resume $D >> $D/run.out 2>&1; else node scripts/t1308-long-run.js 800 1020 --every 100 --dir $D --tag $arm > $D/run.out 2>&1; fi
echo "rc=$?" >> $D/run.out
