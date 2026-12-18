#!/bin/bash
# T2310 한 해 판: T2281 vrun81.sh 갈래 4 판틀 그대로(t1308 · 가상 시계 · 0 → 731 끊지 않음) — 손잡이는 가지 기본(전쟁 켬 · 평년값 켬)이라 env 없음
S=$1; A=4; D=/tmp/t2310/y/a$A-$S
mkdir -p /tmp/t2310/y; cd /home/user/Mini
export T400_BUILD_ACT=0 VILLAGE_CARAVAN_MAX=0 T745_VCLOCK=1 SBC_HOOK=1 T699_ROUTE_CACHE=/tmp/durango-route-cache T2143_OUT=$D-obs T2265_OUT=$D-seen T2281_OUT=$D-day T577_PORT_BASE=45000
unset T2149_DECL_READS_ALL T2149_DEF_AS_READ T2239_ENGAGE_FREE T2265_SEEN_ARMY T2147_HANBANDO_NORMALS
mkdir -p $D-obs $D-seen
M=/home/user/Mini
export NODE_OPTIONS="--require $M/계측/T2143_2026-12-12/t2143-hook.cjs --require $M/계측/T2265_2026-12-18/seen-hook.cjs --require $M/계측/T2281_2026-12-18/obs81.cjs --max-old-space-size=6144 --require $M/scripts/server-baseline-check.js"
if [ -f $D/progress.json ]; then node scripts/t1308-long-run.js --resume $D >> $D.log 2>&1
else node scripts/t1308-long-run.js 731 $S --every 183 --tag a$A-$S --dir $D > $D.log 2>&1; fi
echo "rc=$? DONE" >> $D.log
