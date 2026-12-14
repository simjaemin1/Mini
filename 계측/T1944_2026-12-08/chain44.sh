#!/bin/bash
cd /home/user/Mini
for A in K0 K1 KF; do
  echo "$A start $(date +%H:%M:%S)" >> /home/user/t1936/done44.txt
  setsid env NODE_PATH=node_modules node scripts/t1308-long-run.js --resume /home/user/t1936/$A/run > /home/user/t1936/$A/run.out 2>&1 &
  P=$!; S=0
  while kill -0 $P 2>/dev/null && [ $S -lt 2700 ]; do sleep 15; S=$((S+15)); done
  if kill -0 $P 2>/dev/null; then kill -9 -- -$P; echo "$A KILLED45 $(date +%H:%M:%S)" >> /home/user/t1936/done44.txt; sleep 5; else wait $P; echo "$A rc=$? $(date +%H:%M:%S)" >> /home/user/t1936/done44.txt; fi
done
