#!/bin/bash
# T2143 — 1020 서버 기준선 판틀 t1308 마디 100날 0 → 730 · 관찰기 t2143-hook(값 무변) · $1 = on|off · 죽으면 --resume
ARM=$1; D=/tmp/t2143/$ARM
cd /tmp/t2143/wt
export T400_BUILD_ACT=0 VILLAGE_CARAVAN_MAX=0 T745_VCLOCK=1 SBC_HOOK=1 T699_ROUTE_CACHE=/tmp/durango-route-cache T2143_OUT=/tmp/t2143/obs-$ARM
if [ "$ARM" = off ]; then export T1625_KNOWN_WORLD=0; else unset T1625_KNOWN_WORLD; fi
export NODE_OPTIONS="--require /tmp/t2143/wt/계측/T2143_2026-12-12/t2143-hook.cjs --max-old-space-size=6144 --require /tmp/t2143/wt/scripts/server-baseline-check.js"
if [ -f $D/progress.json ]; then node scripts/t1308-long-run.js --resume $D >> $D.log 2>&1
else node scripts/t1308-long-run.js 730 1020 --every 100 --tag $ARM --dir $D > $D.log 2>&1; fi
echo "rc=$?" >> $D.log
