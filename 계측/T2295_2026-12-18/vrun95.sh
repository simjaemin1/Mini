#!/bin/bash
# T2295 판: vrun95.sh <시드> — T2281 vrun81.sh 갈래 ④ 그대로(나무 = ed0fce02 워크트리 /home/user/bg · 0 → 731 · 마디 183) + 관찰기 root-hook(T2279) · born-hook(T2295)
S=$1; D=/home/user/runs/a4-$S
mkdir -p /home/user/runs; cd /home/user/bg
export T400_BUILD_ACT=0 VILLAGE_CARAVAN_MAX=0 T745_VCLOCK=1 SBC_HOOK=1 T699_ROUTE_CACHE=/home/user/runs/route-cache T2143_OUT=$D-obs T2265_OUT=$D-seen T2281_OUT=$D-day T2279_OUT=$D-root T2295_OUT=$D-born
unset T2149_DECL_READS_ALL T2149_DEF_AS_READ T2239_ENGAGE_FREE T2265_SEEN_ARMY
export T2149_DECL_READS_ALL=1 T2239_ENGAGE_FREE=1
mkdir -p $D-obs $D-seen
H=/home/user/bg/계측
export NODE_OPTIONS="--require $H/T2143_2026-12-12/t2143-hook.cjs --require $H/T2265_2026-12-18/seen-hook.cjs --require $H/T2281_2026-12-18/obs81.cjs --require $H/T2295_2026-12-18/root-hook.cjs --require $H/T2295_2026-12-18/born-hook.cjs --max-old-space-size=6144 --require /home/user/bg/scripts/server-baseline-check.js"
if [ -f $D/progress.json ]; then node scripts/t1308-long-run.js --resume $D >> $D.log 2>&1
else node scripts/t1308-long-run.js 731 $S --every 183 --tag a4-$S --dir $D > $D.log 2>&1; fi
echo "rc=$? DONE" >> $D.log
