#!/bin/bash
# run-bed.sh <이름> <열쇠들> [dyn] — 시드 7 부팅 800날 · 켬 기본(seen) · 그 열쇠 자리만 종전 30(훅) · 관찰기 t1919-obs
N=$1; K=$2; O=/root/t1926r; cd /home/user/Mini; unset T1419_FOOD_NEED
H=/home/user/Mini/계측/T1926_2026-12-08/t1926-hook.cjs; OBS=/home/user/Mini/계측/T1919_2026-12-08/t1919-obs.cjs
NODE_OPTIONS="--require $H --require $OBS" T1926_AT30=$K T1926_SUB=${3:-} T1926_META=$O/bed-$N.meta.json T1912_OUT=$O/bed-$N.json T1912_FROM=0 LAB_SEEDCACHE=/root/t1884w/seedcache-7.json timeout 3600 node scripts/t17-metrics.js 800 7 > $O/bed-$N.log 2>&1
echo "rc=$?" >> $O/bed-$N.log
