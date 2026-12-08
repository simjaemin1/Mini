#!/bin/bash
# run.sh <팔> <시드> — 팔: a(끔) | b(seen) | ka(seen + 링 한 해 전 30날) | kb(seen + 링 한 해 전 무수확 구간) — 랩 부팅 800날
#                       la(뜬 세계 날 800 · 1,825날 · seen + ka 훅)
A=$1; S=$2; cd /home/user/Mini; O=/root/t1905r; mkdir -p $O
OBS=/home/user/Mini/계측/T1893_2026-12-08/t1893-obs.cjs
HOOK=/home/user/Mini/계측/T1905_2026-12-08/t1905-hook.cjs
unset T1419_FOOD_NEED T1437_READS T1893_FAKE T1905_ARM
NO="--require $OBS"
case $A in b) export T1419_FOOD_NEED=seen;; ka|kb) export T1419_FOOD_NEED=seen T1905_ARM=$A; NO="--require $HOOK $NO";; la) export T1419_FOOD_NEED=seen T1905_ARM=ka; NO="--require $HOOK $NO";; esac
if [ "$A" != la ]; then
  NODE_OPTIONS="$NO" T1905_META=$O/$A-$S.meta.json T1893_OUT=$O/$A-$S.json T1893_FROM=0 LAB_SEEDCACHE=/root/t1884w/seedcache-$S.json timeout 3600 node scripts/t17-metrics.js 800 $S > $O/$A-$S.log 2>&1
else
  NODE_OPTIONS="$NO" T1905_META=$O/$A-$S.meta.json T1893_OUT=$O/$A-$S.json T1420_EQ=1 T1420_ALLOW_STALE=1 T1420_LOAD=/root/t1884w/lab-hanbando-$S-d800.v8.gz \
  LAB_SEEDCACHE=/root/t1884w/seedcache-$S.json timeout 3600 node scripts/t17-metrics.js 1825 $S > $O/$A-$S.log 2>&1
fi
echo "rc=$? $(date +%T)" >> $O/$A-$S.log
