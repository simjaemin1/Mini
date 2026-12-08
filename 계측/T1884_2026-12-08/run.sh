#!/bin/bash
# run.sh <팔|none> <시드> — 날 800 뜬 세계에서 1,825날
A=$1; S=$2; cd /home/user/Mini
H=/home/user/Mini/계측/T1884_2026-12-08/t1884-hook.cjs
if [ "$A" = none ]; then NO=""; else NO="--require $H"; fi
NODE_OPTIONS="$NO" T1884_ARM=$([ "$A" = none ] || echo $A) T1884_OUT=/root/t1884r/$A-$S.json \
T1420_EQ=1 T1420_ALLOW_STALE=1 T1420_LOAD=/root/t1884w/lab-hanbando-$S-d800.v8.gz T1420_FP=/root/t1884r/fp-$A-$S.json \
LAB_SEEDCACHE=/root/t1884w/seedcache-$S.json timeout 3600 node scripts/t17-metrics.js 1825 $S > /root/t1884r/$A-$S.log 2>&1
echo "rc=$? $(date +%T)" >> /root/t1884r/$A-$S.log
