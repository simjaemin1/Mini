#!/bin/bash
# T2299 — T2279 seg.sh 판틀(ring 정본 조건 · 가상 시계 · 기준선 지문 훅 · 끊는 날 300 · 339) 을 <날> 까지 + dep-hook(맨 앞) + root-hook
#   bash run99.sh <off|on> <시드> <날> [덧 env…]   판 폴더 /dev/shm/t2299/<팔>-<시드>
arm=$1; s=$2; days=$3; shift 3; D=/dev/shm/t2299/$arm-$s; rm -rf $D; mkdir -p $D /dev/shm/t2299/tmp
M=/home/user/Mini; cd $M; H=$M/계측/T2299_2026-12-18
E=""; [ ${arm%%_*} = on ] && E="T2147_HANBANDO_NORMALS=1"
env $E "$@" TMPDIR=/dev/shm/t2299/tmp T745_VCLOCK=1 VILLAGE_CARAVAN_MAX=0 T400_BUILD_ACT=0 T699_ROUTE_CACHE=/dev/shm/t2299/route-cache SBC_HOOK=1 T2279_OUT=$D/obs T2299_DEP=$D/dep \
  NODE_OPTIONS="--require $H/dep-hook.cjs --require $H/gift-hook.cjs --require $M/계측/T2279_2026-12-18/root-hook.cjs --require $M/scripts/server-baseline-check.js" \
  node scripts/t1308-long-run.js $days $s --cuts 300,339 --dir $D --tag $arm > $D.out 2>&1
echo "rc=$?" >> $D.out; touch $D.done
