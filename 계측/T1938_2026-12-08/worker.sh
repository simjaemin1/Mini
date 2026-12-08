#!/bin/bash
# worker.sh — /root/t1938r/q.txt 줄마다 "팔 시드" 하나씩(flock 로 나눠 가짐)
Q=/root/t1938r/q.txt
while true; do
  L=$(flock /root/t1938r/q.lock bash -c 'l=$(head -1 '$Q'); [ -n "$l" ] && sed -i 1d '$Q'; echo "$l"')
  [ -z "$L" ] && break
  bash /home/user/Mini/계측/T1938_2026-12-08/run.sh $L
done
