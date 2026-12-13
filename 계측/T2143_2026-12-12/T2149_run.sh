#!/bin/bash
# T2149 — T2143 판틀(1020 · t1308 100날 0 → 730 · 관찰기 t2143-hook) · $1 = ga | na | off · 죽으면 --resume
ARM=$1; D=/tmp/t2149/$ARM
cd /tmp/t2149/wt
export T400_BUILD_ACT=0 VILLAGE_CARAVAN_MAX=0 T745_VCLOCK=1 SBC_HOOK=1 T699_ROUTE_CACHE=/tmp/durango-route-cache T2143_OUT=/tmp/t2149/obs-$ARM T1625_KNOWN_WORLD=0
unset T2149_DECL_READS_ALL T2149_DEF_AS_READ
[ "$ARM" = ga ] && export T2149_DECL_READS_ALL=1
[ "$ARM" = na ] && export T2149_DEF_AS_READ=1
RH=""; [ "$ARM" = off ] && RH="--require /tmp/t2149/wt/계측/T2143_2026-12-12/t2149-rout-hook.cjs "
export NODE_OPTIONS="${RH}--require /tmp/t2149/wt/계측/T2143_2026-12-12/t2143-hook.cjs --max-old-space-size=6144 --require /tmp/t2149/wt/scripts/server-baseline-check.js"
if [ -f $D/progress.json ]; then node scripts/t1308-long-run.js --resume $D >> $D.log 2>&1
else node scripts/t1308-long-run.js 730 1020 --every 100 --tag $ARM --dir $D > $D.log 2>&1; fi
echo "rc=$?" >> $D.log
