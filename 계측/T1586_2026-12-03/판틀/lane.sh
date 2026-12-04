#!/bin/bash
# T1586 줄 하나 — jobs.txt 머리에서 꺼내 돈다(flock) · 빈 줄이면 끝
R=/root/t1586runs; Q=$R/jobs.txt; export LANE=$1
while true; do
  J=$(flock $R/jobs.lock bash -c "head -1 $Q; sed -i '1d' $Q")
  [ -z "$J" ] && break
  echo "$(date -u +%FT%TZ) lane$1 start $J" >> $R/lanes.log
  bash -c "$J"
done
echo "$(date -u +%FT%TZ) lane$1 done" >> $R/lanes.log
