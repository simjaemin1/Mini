#!/bin/bash
# run.sh <팔> <시드> — 팔: a | b | c | ka | kb(뜬 세계 · 날 800 에서 1,825날) · boota | bootb(부팅 800날)
A=$1; S=$2; cd /home/user/Mini; O=/root/t1893r; mkdir -p $O
OBS=/home/user/Mini/계측/T1893_2026-12-08/t1893-obs.cjs
unset T1419_FOOD_NEED T1437_READS T1893_FAKE
case $A in b|bootb) export T1419_FOOD_NEED=seen;; c) export T1419_FOOD_NEED=seen T1437_READS=house,mine;; ka|kb) export T1893_FAKE=$A;; esac
if [ "${A#boot}" != "$A" ]; then
  NODE_OPTIONS="--require $OBS" T1893_OUT=$O/$A-$S.json T1893_FROM=0 LAB_SEEDCACHE=/root/t1884w/seedcache-$S.json timeout 3600 node scripts/t17-metrics.js 800 $S > $O/$A-$S.log 2>&1
else
  NODE_OPTIONS="--require $OBS" T1893_OUT=$O/$A-$S.json T1420_EQ=1 T1420_ALLOW_STALE=1 T1420_LOAD=/root/t1884w/lab-hanbando-$S-d800.v8.gz T1420_FP=$O/fp-$A-$S.json \
  LAB_SEEDCACHE=/root/t1884w/seedcache-$S.json timeout 5400 node scripts/t17-metrics.js 1825 $S > $O/$A-$S.log 2>&1
fi
echo "rc=$? $(date +%T)" >> $O/$A-$S.log
