#!/bin/bash
# T2281 판: vrun81.sh <시드> <갈래 1|2|3|4> — T2265 vrun.sh 판틀 그대로(t1308 · 가상 시계 · 0 → 731 끊지 않음) + 갈래 손잡이 + obs81 마을-날 관찰기
S=$1; A=$2; D=/tmp/t2281/a$A-$S
mkdir -p /tmp/t2281; cd /home/user/bg
export T400_BUILD_ACT=0 VILLAGE_CARAVAN_MAX=0 T745_VCLOCK=1 SBC_HOOK=1 T699_ROUTE_CACHE=/tmp/durango-route-cache T2143_OUT=$D-obs T2265_OUT=$D-seen T2281_OUT=$D-day
unset T2149_DECL_READS_ALL T2149_DEF_AS_READ T2239_ENGAGE_FREE T2265_SEEN_ARMY
[ "$A" = 2 ] && export T2149_DECL_READS_ALL=1
[ "$A" = 3 ] && export T2149_DEF_AS_READ=1
[ "$A" = 4 ] && export T2149_DECL_READS_ALL=1 T2239_ENGAGE_FREE=1
mkdir -p $D-obs $D-seen
export NODE_OPTIONS="--require /home/user/bg/계측/T2143_2026-12-12/t2143-hook.cjs --require /home/user/bg/계측/T2265_2026-12-18/seen-hook.cjs --require /home/user/bg/계측/T2281_2026-12-18/obs81.cjs --max-old-space-size=6144 --require /home/user/bg/scripts/server-baseline-check.js"
if [ -f $D/progress.json ]; then node scripts/t1308-long-run.js --resume $D >> $D.log 2>&1
else node scripts/t1308-long-run.js 731 $S --every 183 --tag a$A-$S --dir $D > $D.log 2>&1; fi
echo "rc=$? DONE" >> $D.log
