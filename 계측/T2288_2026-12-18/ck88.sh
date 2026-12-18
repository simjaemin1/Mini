#!/bin/bash
# T2288 — T2247 ck.sh 꼴 · 판정 126 켬 기본 나무(w88)로 1020 0 → 366(마디 182) → 날 364 체크포인트(첫 선포 365 · 첫 싸움 366 앞) · 관찰기 t2143
D=/tmp/t2288/ck; R=/home/user/w88
cd $R
export T400_BUILD_ACT=0 VILLAGE_CARAVAN_MAX=0 T745_VCLOCK=1 SBC_HOOK=1 T699_ROUTE_CACHE=/tmp/durango-route-cache T2143_OUT=/tmp/t2288/obs-ck
unset T2149_DECL_READS_ALL T2149_DEF_AS_READ T2239_ENGAGE_FREE
mkdir -p /tmp/t2288/obs-ck
export NODE_OPTIONS="--require $R/계측/T2143_2026-12-12/t2143-hook.cjs --max-old-space-size=6144 --require $R/scripts/server-baseline-check.js"
if [ -f $D/progress.json ]; then node scripts/t1308-long-run.js --resume $D >> $D.log 2>&1
else node scripts/t1308-long-run.js 366 1020 --every 182 --tag ck364 --dir $D > $D.log 2>&1; fi
echo "rc=$? DONE" >> $D.log
