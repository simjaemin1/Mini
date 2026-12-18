#!/bin/bash
# b60.sh <이름> <날> <끊는 날> [미끼] — test-t2077 판틀 env 그대로(기준선 훅 · 가상 시계 · 하네스 파일 프리로드)
w=$1; N=$2; K=$3; B=$4; T=/dev/shm/t2272w; D=/dev/shm/t2077/$w; mkdir -p /dev/shm/t2077/tmp-$w; cd $T
export TMPDIR=/dev/shm/t2077/tmp-$w T400_BUILD_ACT=0 VILLAGE_CARAVAN_MAX=0 T745_VCLOCK=1 SBC_HOOK=1 T699_ROUTE_CACHE=/dev/shm/t2272/route-cache
export NODE_OPTIONS="--require $T/scripts/server-baseline-check.js --require $T/scripts/test-t2077-resume-100.js"
[ -n "$B" ] && export T2077_BAIT=$B
C="--cuts $K"; [ "$K" = "0" ] && C="--every 300"
setsid node scripts/t1308-long-run.js $N 1020 $C --tag $w --dir $D > /home/user/t2077/$w.log 2>&1 &
echo "띄움 $! $(TZ=Asia/Seoul date +%H:%M)" >> /home/user/t2077/$w.log
