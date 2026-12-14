#!/bin/bash
f=$1; cd /home/user/Mini
s=$(date +%s); env T1440_ROAD_RULE=1 T1466_ROAD_FAST=1 T1492_ROAD_SLICE=1 T1470_ROAD_PIN=1 T1447_PERSON_GRUDGE=1 T1520_PUNISH_FLOW=1 timeout ${TO:-900} node scripts/$f > /tmp/t1914/hr/$f.out 2>&1; rc=$?
echo "$f rc=$rc $(( $(date +%s)-s ))s $(grep -E '결과|PASS|통과' /tmp/t1914/hr/$f.out | tail -1 | cut -c1-120)" >> /tmp/t1914/hr/sum.txt
