#!/bin/bash
cd /home/user/Mini; export LAB_SEEDCACHE=/tmp/t1625pan/seedcache.json
F="T1705_DIST=1 T1707_X=1 T1711_X=1 T1714_X=1"
for s in 1020 7; do env $F T1703_OBS_OUT=/tmp/t1714/off-$s.json node -r ./scripts/t1703-observe.cjs scripts/t17-metrics.js 400 $s > /tmp/t1714/off-$s.txt 2>&1 & done; wait
for s in 1020 7; do env $F T726_ONE_TARGET=1 T1703_OBS_OUT=/tmp/t1714/t726-$s.json node -r ./scripts/t1703-observe.cjs scripts/t17-metrics.js 400 $s > /tmp/t1714/t726-$s.txt 2>&1 & done; wait
echo done > /tmp/t1714/done1.txt
