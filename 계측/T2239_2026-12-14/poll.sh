#!/bin/bash
# 판 로그마다 "[T731] 창 N 닫음" 마지막 N 을 5초마다 적음 → 날 벽시계 초
while true; do
  for L in /tmp/t2239/s*.log; do
    grep -q DONE $L && continue
    d=$(grep -o '/tmp/sbc-\w*' $L | head -1); [ -n "$d" ] || continue
    f=$(ls $d/sbc-*.log 2>/dev/null | head -1); [ -n "$f" ] || continue
    n=$(tail -c 2000000 $f | grep -a -o 'T731\] 창 [0-9]* 닫음' | tail -1 | sed 's/.*창 //; s/ 닫음//')
    echo "$(date +%s) $(basename $L .log) $n" >> /tmp/t2239/poll.txt
  done
  sleep 5
done
