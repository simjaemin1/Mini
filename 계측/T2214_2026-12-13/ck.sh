#!/bin/bash
# T2214 — 정본 판틀(four.json 넷 켬) 시드 42 + T1725_WOOD_NEED=1 을 날 365 까지(T2204 ck.sh 꼴)
D=/tmp/t2214/ck
cd /tmp/t2214/wt
export T400_BUILD_ACT=0 VILLAGE_CARAVAN_MAX=0 T745_VCLOCK=1 SBC_HOOK=1 T699_ROUTE_CACHE=/tmp/durango-route-cache T2143_OUT=/tmp/t2214/obs-ck
export T2094_MASON_REAL_OUT=1 T2114_DOOR_CAN_MAKE=1 T2093_SUBSIST_NO_FOOD=1 T2112_SUBSIST_NO_DUP=1 T1725_WOOD_NEED=1
unset T1625_KNOWN_WORLD T2149_DECL_READS_ALL T2149_DEF_AS_READ
export NODE_OPTIONS="--require /tmp/t2214/wt/계측/T2143_2026-12-12/t2143-hook.cjs --max-old-space-size=6144 --require /tmp/t2214/wt/scripts/server-baseline-check.js"
if [ -f $D/progress.json ]; then node scripts/t1308-long-run.js --resume $D >> $D.log 2>&1
else node scripts/t1308-long-run.js 365 42 --every 183 --tag ck365 --dir $D > $D.log 2>&1; fi
echo "rc=$?" >> $D.log
