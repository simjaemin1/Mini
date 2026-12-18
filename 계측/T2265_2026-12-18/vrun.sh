#!/bin/bash
# T2265 사실 표 판: vrun.sh <시드> — 정본 판틀(t1308 · 가상 시계 · 몸 상한 기본 1 · 캐러밴 0 · 집 끔) 0 → 731날(전쟁 첫 해 = 365 ~ 730) · 관찰기 t2143 + seen-hook
S=$1; D=/tmp/t2265/v$S
cd /home/user/bg
export T400_BUILD_ACT=0 VILLAGE_CARAVAN_MAX=0 T745_VCLOCK=1 SBC_HOOK=1 T699_ROUTE_CACHE=/tmp/durango-route-cache T2143_OUT=$D-obs T2265_OUT=$D-seen
unset T2149_DECL_READS_ALL T2149_DEF_AS_READ T2239_ENGAGE_FREE T2265_SEEN_ARMY
export NODE_OPTIONS="--require /home/user/bg/계측/T2143_2026-12-12/t2143-hook.cjs --require /home/user/bg/계측/T2265_2026-12-18/seen-hook.cjs --max-old-space-size=6144 --require /home/user/bg/scripts/server-baseline-check.js"
if [ -f $D/progress.json ]; then node scripts/t1308-long-run.js --resume $D >> $D.log 2>&1
else node scripts/t1308-long-run.js 731 $S --every 183 --tag w$S --dir $D > $D.log 2>&1; fi
echo "rc=$? DONE" >> $D.log
