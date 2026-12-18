#!/bin/bash
# T2279 — seg.sh 와 같은 판틀 · 날 340 까지만(끊는 날 300 · 339 같음) · 체크포인트 안 뜸 · 1020 관찰기 다시(K 분해 · 나무 들여옴 칸)
arm=$1; s=$2; D=/dev/shm/t2279/r-$arm-$s; mkdir -p $D /dev/shm/t2279/tmp
M=/home/user/Mini; cd $M
E=""; [ $arm = on ] && E="T2147_HANBANDO_NORMALS=1"
env $E TMPDIR=/dev/shm/t2279/tmp T745_VCLOCK=1 VILLAGE_CARAVAN_MAX=0 T400_BUILD_ACT=0 T699_ROUTE_CACHE=/dev/shm/t2279/route-cache SBC_HOOK=1 T2279_OUT=$D/obs \
  NODE_OPTIONS="--require $M/계측/T2279_2026-12-18/root-hook.cjs --require $M/scripts/server-baseline-check.js" \
  node scripts/t1308-long-run.js 340 $s --cuts 300,339 --dir $D --tag r$arm > /dev/shm/t2279/run-r-$arm-$s.out 2>&1
echo "rc=$?" >> /dev/shm/t2279/run-r-$arm-$s.out; rm -rf $D/ck $D/w.db*
