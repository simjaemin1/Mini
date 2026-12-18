#!/bin/bash
# T2279 — ring 정본 판틀(서버 기준선 cond + 가상 시계 + 기준선 지문 훅) 을 t1308 마디로(끊는 날 300 · 339) 400날 · 관찰기 root-hook
#   bash seg.sh <off|on> <시드> · 판 폴더 /dev/shm/t2279/<팔>-<시드> · ck 300 · 339 는 grab 이 /dev/shm/t2279/ck-<팔>-<시드>-<날> 로 떠 둔다
arm=$1; s=$2; D=/dev/shm/t2279/$arm-$s; mkdir -p $D /dev/shm/t2279/tmp
M=/home/user/Mini; cd $M
E=""; [ $arm = on ] && E="T2147_HANBANDO_NORMALS=1"
( for d in 300 339; do until node -e "const p=require('$D/progress.json');process.exit(p.ck>=$d?0:1)" 2>/dev/null; do sleep 5; done
    G=/dev/shm/t2279/ck-$arm-$s-$d; mkdir -p $G/ck; cp $D/ck/* $G/ck/; cp $D/progress.json $G/progress.json; echo "ck $(node -e "console.log(require('$D/progress.json').ck)")" > $G/grab.txt; done ) &
env $E TMPDIR=/dev/shm/t2279/tmp T745_VCLOCK=1 VILLAGE_CARAVAN_MAX=0 T400_BUILD_ACT=0 T699_ROUTE_CACHE=/dev/shm/t2279/route-cache SBC_HOOK=1 T2279_OUT=$D/obs \
  NODE_OPTIONS="--require $M/계측/T2279_2026-12-18/root-hook.cjs --require $M/scripts/server-baseline-check.js" \
  node scripts/t1308-long-run.js 400 $s --cuts 300,339 --dir $D --tag $arm > /dev/shm/t2279/run-$arm-$s.out 2>&1
echo "rc=$?" >> /dev/shm/t2279/run-$arm-$s.out; wait
