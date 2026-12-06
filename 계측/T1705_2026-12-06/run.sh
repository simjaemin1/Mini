#!/bin/bash
cd /home/user/Mini; export LAB_SEEDCACHE=/tmp/t1625pan/seedcache.json T1705_DIST=1
A=$1; S=$2
case $A in off) ;; cal) export T1152_MARKET=1 T1152_ONLY=cal;; mkt) export T1152_MARKET=1;; esac
T0=$(date +%s); T1703_OBS_OUT=/tmp/t1705/$A-$S.json node -r ./scripts/t1703-observe.cjs scripts/t17-metrics.js 400 $S > /tmp/t1705/$A-$S.txt 2>&1
echo "$A-$S rc=$? $(( $(date +%s)-T0 ))s" >> /tmp/t1705/done.txt
