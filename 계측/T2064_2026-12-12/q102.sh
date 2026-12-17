#!/bin/bash
# 판틀 가름 시험: t1308 한 마디 45날 — 훅 A(서버 기준선 훅 얹음) · B(없음)
arm=$1; D=/tmp/t2064/q102$arm; rm -rf $D; mkdir -p $D
cd /tmp/t1974/flip
export T745_VCLOCK=1 VILLAGE_CARAVAN_MAX=0 T400_BUILD_ACT=0 T699_ROUTE_CACHE=/tmp/durango-route-cache T2064_OUT=$D/obs
if [ $arm = A ]; then export SBC_HOOK=1 NODE_OPTIONS="--require /tmp/t2064/obs64.cjs --require /tmp/t1974/flip/scripts/server-baseline-check.js"; else export NODE_OPTIONS="--require /tmp/t2064/obs64.cjs"; fi
node scripts/t1308-long-run.js 102 1020 --every 200 --dir $D --tag q > $D/run.out 2>&1; echo "rc=$?" >> $D/run.out
rm -f $D/w.db*
