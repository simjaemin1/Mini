#!/bin/bash
# T2129 덧 — 켬(미설정) 1020 서버 기준선 판틀을 t1308 마디(100날)로 0 → 715 · 죽으면 --resume
cd /tmp/t2129/wt
export T400_BUILD_ACT=0 VILLAGE_CARAVAN_MAX=0 T745_VCLOCK=1 SBC_HOOK=1 T699_ROUTE_CACHE=/tmp/durango-route-cache
unset T1625_KNOWN_WORLD
export NODE_OPTIONS="--max-old-space-size=6144 --require /tmp/t2129/wt/scripts/server-baseline-check.js"
if [ -f /tmp/t2129/W/progress.json ]; then node scripts/t1308-long-run.js --resume /tmp/t2129/W >> /tmp/t2129/W.log 2>&1
else node scripts/t1308-long-run.js 715 1020 --every 100 --tag W --dir /tmp/t2129/W > /tmp/t2129/W.log 2>&1; fi
echo "rc=$?" >> /tmp/t2129/W.log
