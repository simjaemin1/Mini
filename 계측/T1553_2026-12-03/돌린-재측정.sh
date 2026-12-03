#!/bin/bash
cd /tmp/wt-t1553; S=/tmp/t1553-data/w1123.db; R=/tmp/t1553-data/res; T=계측/T1553_2026-12-03; export DISPLAY=:99
for arm in off on; do
  node $T/t1553-live.js --engine chrome --arm $arm --seed $S --out $R/probe2-chrome-$arm.json --shots /tmp/t1553-shots-p2 --runs 1 --nowalk --nolag > $R/probe2-chrome-$arm.log 2>&1
  pkill -f "server/zone.js" ; pkill -f "server/central.js"; sleep 3
done
echo P2DONE >> $R/times.txt
