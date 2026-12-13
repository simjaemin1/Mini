#!/bin/bash
# T2204 (T2189 판틀) — 넷 켬 + 소식 켬 1020 을 날 364 까지(첫 선포 날 365 · 첫 싸움 366 의 하루 앞) · T2168 판틀 꼴 · 관찰기 t2143-hook
D=/tmp/t2204/ck
cd /tmp/t2204/wt
export T400_BUILD_ACT=0 VILLAGE_CARAVAN_MAX=0 T745_VCLOCK=1 SBC_HOOK=1 T699_ROUTE_CACHE=/tmp/durango-route-cache T2143_OUT=/tmp/t2204/obs-ck
export T2094_MASON_REAL_OUT=1 T2114_DOOR_CAN_MAKE=1 T2093_SUBSIST_NO_FOOD=1 T2112_SUBSIST_NO_DUP=1
unset T1625_KNOWN_WORLD T2149_DECL_READS_ALL T2149_DEF_AS_READ
export NODE_OPTIONS="--require /tmp/t2204/wt/계측/T2143_2026-12-12/t2143-hook.cjs --max-old-space-size=6144 --require /tmp/t2204/wt/scripts/server-baseline-check.js"
if [ -f $D/progress.json ]; then node scripts/t1308-long-run.js --resume $D >> $D.log 2>&1
else node scripts/t1308-long-run.js 366 1020 --every 182 --tag ck364 --dir $D > $D.log 2>&1; fi
echo "rc=$?" >> $D.log
