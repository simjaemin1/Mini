#!/bin/bash
f=$1; cd /home/user/Mini
s=$(date +%s); env -u T1440_ROAD_RULE -u T1466_ROAD_FAST -u T1492_ROAD_SLICE -u T1470_ROAD_PIN -u T1447_PERSON_GRUDGE -u T1520_PUNISH_FLOW timeout ${TO:-900} node scripts/$f > /tmp/t1914/hroff/$f.out 2>&1; rc=$?
echo "$f rc=$rc $(( $(date +%s)-s ))s $(grep -E '결과|PASS|통과' /tmp/t1914/hroff/$f.out | tail -1 | cut -c1-120)" >> /tmp/t1914/hroff/sum.txt
