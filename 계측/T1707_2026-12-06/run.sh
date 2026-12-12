#!/bin/bash
cd /home/user/Mini; export LAB_SEEDCACHE=/tmp/t1625pan/seedcache.json
for s in 1020 7; do T1707_X=1 T1703_OBS_OUT=/tmp/t1707/off-$s.json node -r ./scripts/t1703-observe.cjs scripts/t17-metrics.js 400 $s > /tmp/t1707/off-$s.txt 2>&1 & done; wait; echo done > /tmp/t1707/done.txt
