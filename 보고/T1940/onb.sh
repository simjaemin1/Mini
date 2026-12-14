#!/bin/bash
# onb.sh — 켬 한 벌에서 손잡이 하나씩 빼며 Q14 · Q19
cd /home/user/Mini
ALL="T1440_ROAD_RULE T1466_ROAD_FAST T1492_ROAD_SLICE T1470_ROAD_PIN T1447_PERSON_GRUDGE T1520_PUNISH_FLOW"
for drop in NONE $ALL; do
  E=""; for k in $ALL; do [ "$k" = "$drop" ] || E="$E $k=1"; done
  env $E ONB_BB_ONLY=on timeout 900 node scripts/test-onb-blackbox.js > /tmp/t1940/onb/drop-$drop.out 2>&1
  echo "drop=$drop $(grep -E '✗ Q14|✓ Q14' /tmp/t1940/onb/drop-$drop.out | cut -c1-12) $(grep -E '✗ Q19|✓ Q19' /tmp/t1940/onb/drop-$drop.out | cut -c1-12) $(grep -E 'Q19' /tmp/t1940/onb/drop-$drop.out | tail -1 | cut -c1-200)" >> /tmp/t1940/onb/sum.txt
done
echo fin > /tmp/t1940/onb/done
