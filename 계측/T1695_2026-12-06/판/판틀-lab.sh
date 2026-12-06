#!/bin/bash
cd /home/user/Mini; export LAB_SEEDCACHE=/tmp/t1625pan/seedcache.json
A=$1; S=$2; [ "$A" != 0 ] && export T1625_KNOWN_WORLD=$A
T1695_OBS_OUT=/tmp/t1695/a$A-$S.json node -r ./scripts/t1695-observe.cjs scripts/t17-metrics.js 400 $S > /tmp/t1695/a$A-$S.txt 2>&1
echo "a$A-$S rc=$?" >> /tmp/t1695/done.txt
