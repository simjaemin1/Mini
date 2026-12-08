#!/bin/bash
# seen.sh <seed> — 고친 seen 부팅 800날(관찰기 T1893 · 훅 없음)
cd /home/user/Mini; NODE_OPTIONS="--require /home/user/Mini/계측/T1893_2026-12-08/t1893-obs.cjs" T1419_FOOD_NEED=seen T1893_OUT=/root/t1907r/seen-$1.json T1893_FROM=0 LAB_SEEDCACHE=/root/t1884w/seedcache-$1.json timeout 3600 node scripts/t17-metrics.js 800 $1 > /root/t1907r/seen-$1.log 2>&1; echo "rc=$?" >> /root/t1907r/seen-$1.log
