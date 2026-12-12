#!/bin/bash
# 사용: go.sh <이름> <날> <마디> [더할 env…] — 정본 cond · 가상 시계 · 서버 기준선 지문 훅
n=$1; days=$2; every=$3; shift 3; D=/tmp/t2098/$n; mkdir -p $D
cd /tmp/t1974/flip
export T745_VCLOCK=1 VILLAGE_CARAVAN_MAX=0 T400_BUILD_ACT=0 T699_ROUTE_CACHE=/tmp/durango-route-cache SBC_HOOK=1 NODE_OPTIONS="--require /tmp/t1974/flip/scripts/server-baseline-check.js" "$@"
if [ -f $D/progress.json ]; then node scripts/t1308-long-run.js --resume $D >> $D/run.out 2>&1; else node scripts/t1308-long-run.js $days 1020 --every $every --dir $D --tag $n > $D/run.out 2>&1; fi
echo "rc=$?" >> $D/run.out; rm -f $D/w.db*
