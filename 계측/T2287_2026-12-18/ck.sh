#!/bin/bash
# T2287 (T2247 ck.sh 판틀 그대로 · 자리만 이 나무) — 지금 가지(손잡이 미설정 = main 과 같은 세계) 1020 을 t1308 182날 마디로 366 까지 → 날 364 체크포인트(첫 선포 365)
D=/tmp/t2287/ck
cd /home/user/Mini
mkdir -p /tmp/t2287
export T400_BUILD_ACT=0 VILLAGE_CARAVAN_MAX=0 T745_VCLOCK=1 SBC_HOOK=1 T699_ROUTE_CACHE=/tmp/durango-route-cache T2143_OUT=/tmp/t2287/obs-ck
unset T2149_DECL_READS_ALL T2149_DEF_AS_READ T2239_ENGAGE_FREE T2287_PLAYER_JOIN
export NODE_OPTIONS="--require /home/user/Mini/계측/T2143_2026-12-12/t2143-hook.cjs --max-old-space-size=6144 --require /home/user/Mini/scripts/server-baseline-check.js"
if [ -f $D/progress.json ]; then node scripts/t1308-long-run.js --resume $D >> $D.log 2>&1
else node scripts/t1308-long-run.js 366 1020 --every 182 --tag ck364 --dir $D > $D.log 2>&1; fi
echo "rc=$? DONE" >> $D.log
