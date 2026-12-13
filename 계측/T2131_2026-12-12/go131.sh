#!/bin/bash
# go131.sh <off|on> — 1020 · 800날 · 100날 마디(t1308) · 정본 판틀 조건(T2064 go.sh 그대로) · 나무 /home/user/Mini(계측 나무 cfe8dbb6a)
arm=$1; D=/home/user/t2131/seg/$arm; mkdir -p $D
cd /home/user/Mini
export T745_VCLOCK=1 VILLAGE_CARAVAN_MAX=0 T400_BUILD_ACT=0 T699_ROUTE_CACHE=/tmp/durango-route-cache T2131_OUT=$D/obs T2131_Z=$D/z T2131_ZSEG=1 NODE_OPTIONS="--require /home/user/t2131/obs131.cjs --require /home/user/t2131/zero131.cjs"
[ $arm = on ] && export T2094_MASON_REAL_OUT=1 T2114_DOOR_CAN_MAKE=1 T2093_SUBSIST_NO_FOOD=1 T2112_SUBSIST_NO_DUP=1
if [ -f $D/progress.json ]; then node scripts/t1308-long-run.js --resume $D >> $D/run.out 2>&1; else node scripts/t1308-long-run.js 800 1020 --every 100 --dir $D --tag $arm > $D/run.out 2>&1; fi
echo "rc=$?" >> $D/run.out
