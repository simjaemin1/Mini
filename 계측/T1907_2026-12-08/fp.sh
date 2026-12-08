#!/bin/bash
# fp.sh <tree> <tag> <seed> — 끔 200날 지문
cd $1; unset T1419_FOOD_NEED; T1420_EQ=1 T1420_FP=/root/t1907r/fp-$2-$3.json LAB_SEEDCACHE=/root/t1884w/seedcache-$3.json timeout 1800 node scripts/t17-metrics.js 200 $3 > /root/t1907r/fp-$2-$3.log 2>&1; echo "rc=$?" >> /root/t1907r/fp-$2-$3.log
