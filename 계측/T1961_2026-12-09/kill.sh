#!/bin/bash
# kill.sh <트리> <이름> — 1020 몸 상한 판틀(T1942 runm 꼴) 0 → 90 · 날 61 들어 900틱에 SIGKILL(관찰기 T1951)
W=$1; T=$2; D=/home/user/t1961/$T; rm -rf $D
cd $W && env NODE_OPTIONS="--require /home/user/Mini/계측/T1961_2026-12-09/t1961-obs.cjs --require $W/scripts/t650-print.js" T1951_OUT=/home/user/t1961/$T.obs.jsonl T1951_KILL=62:4 T1961_ATOMIC=1 T1951_LINE=$(grep -n '^setInterval(() => {' $W/server/zone.js | sed -n 6p | cut -d: -f1) VILLAGE_CARAVAN_MAX=0 T400_BUILD_ACT=0 T1195_HUNT_REAL=0 T862_ECON_FAST=0 T745_VCLOCK=1 timeout 3600 node scripts/t1308-long-run.js 90 1020 --dir $D --tag $T > /home/user/t1961/$T.out 2>&1; echo "rc=$?" >> /home/user/t1961/$T.out
