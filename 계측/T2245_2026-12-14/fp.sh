#!/bin/bash
cd /dev/shm/t2245m && T1420_EQ=1 T1420_FP=/home/user/t2245/fp-main.json node scripts/t17-metrics.js 200 1020 > /home/user/t2245/fp-main.log 2>&1
cd /dev/shm/t2245w && T1420_EQ=1 T1420_FP=/home/user/t2245/fp-on.json node scripts/t17-metrics.js 200 1020 > /home/user/t2245/fp-on.log 2>&1
cd /dev/shm/t2245w && T2216_RING_FAR=16 T2154_SIDE_SITES=0 T1420_EQ=1 T1420_FP=/home/user/t2245/fp-rev.json node scripts/t17-metrics.js 200 1020 > /home/user/t2245/fp-rev.log 2>&1
for s in 1020 7 42; do cd /dev/shm/t2245w && node scripts/t17-metrics.js 800 $s > /home/user/t2245/lab-$s.log 2>&1; done
touch /home/user/t2245/fp.done
