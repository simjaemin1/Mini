#!/bin/bash
# run272.sh <이름> <시드> <추가 env JSON> — 서버 기준선 판틀(t1308 · 0 → 800 · 마디 100 · 가상 시계 · 기준선 훅) + 관찰기 obs83(마을 날 · 고리) · T2147 obs-hook(사람 · 굶어) · who272(곳간 나무 드나듦)
w=$1; S=$2; X=$3; T=/dev/shm/t2272w; D=/dev/shm/t2272/$w; L=/home/user/t2272
mkdir -p /dev/shm/t2272/tmp-$w
cd $T
export TMPDIR=/dev/shm/t2272/tmp-$w T400_BUILD_ACT=0 VILLAGE_CARAVAN_MAX=0 T745_VCLOCK=1 SBC_HOOK=1 T699_ROUTE_CACHE=/dev/shm/t2272/route-cache
export T2272_ROOT=$T LIVE_OUT=$L/$w.live.jsonl T2147_OBS=$L/$w.obs T2272_WHO=$L/$w.who.jsonl T2272_WHO_V='광산6,광산1,광산4,농촌4,어촌16,어촌8,어촌4,농촌14,광산2,어촌1,어촌11,어촌13,농촌22,농촌17'
export NODE_OPTIONS="--require $T/scripts/server-baseline-check.js --require /tmp/t2183/obs83.cjs --require $L/obs-hook.cjs --require $L/who272.cjs"
for kv in $(node -e 'const o=JSON.parse(process.argv[1]||"{}");for(const k in o)console.log(k+"="+o[k])' "$X"); do export "$kv"; done
if [ -f $D/progress.json ]; then setsid node scripts/t1308-long-run.js --resume $D >> $L/$w.runner.log 2>&1 &
else setsid node scripts/t1308-long-run.js 800 $S --every 100 --tag $w --dir $D >> $L/$w.runner.log 2>&1 & fi
echo "띄움 pid $! $(TZ=Asia/Seoul date +%H:%M) env $X" >> $L/$w.runner.log
