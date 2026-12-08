#!/bin/bash
# obs.sh <팔 a|s> <시드> — 부팅 800날 · T1907 관찰기
cd /home/user/Mini; unset T1419_FOOD_NEED; [ "$1" = s ] && export T1419_FOOD_NEED=seen
NODE_OPTIONS="--require /home/user/Mini/계측/T1907_2026-12-08/t1907-obs.cjs" T1907_OUT=/root/t1907r/o$1-$2.json T1907_FROM=0 LAB_SEEDCACHE=/root/t1884w/seedcache-$2.json timeout 3600 node scripts/t17-metrics.js 800 $2 > /root/t1907r/o$1-$2.log 2>&1; echo "rc=$? $(date +%T)" >> /root/t1907r/o$1-$2.log
