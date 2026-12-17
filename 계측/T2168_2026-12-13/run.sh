#!/bin/bash
# T2168 — T2143 판틀(t1308 100날 마디 0 → 730 · 관찰기 t2143-hook) · 넷 켬 env + 소식 켬(T1625 기본) · $1 = 시드 · $2 = off|ga|na · 죽으면 --resume
S=$1; ARM=$2; T=s$S-$ARM; D=/tmp/t2168/$T
cd /tmp/t2168/wt
export T400_BUILD_ACT=0 VILLAGE_CARAVAN_MAX=0 T745_VCLOCK=1 SBC_HOOK=1 T699_ROUTE_CACHE=/tmp/durango-route-cache T2143_OUT=/tmp/t2168/obs-$T
export T2094_MASON_REAL_OUT=1 T2114_DOOR_CAN_MAKE=1 T2093_SUBSIST_NO_FOOD=1 T2112_SUBSIST_NO_DUP=1
unset T1625_KNOWN_WORLD T2149_DECL_READS_ALL T2149_DEF_AS_READ
[ "$ARM" = ga ] && export T2149_DECL_READS_ALL=1
[ "$ARM" = na ] && export T2149_DEF_AS_READ=1
export NODE_OPTIONS="--require /tmp/t2168/wt/계측/T2143_2026-12-12/t2143-hook.cjs --max-old-space-size=6144 --require /tmp/t2168/wt/scripts/server-baseline-check.js"
if [ -f $D/progress.json ]; then node scripts/t1308-long-run.js --resume $D >> $D.log 2>&1
else node scripts/t1308-long-run.js 730 $S --every 100 --tag $T --dir $D > $D.log 2>&1; fi
echo "rc=$?" >> $D.log
