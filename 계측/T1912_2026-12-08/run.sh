#!/bin/bash
# run.sh <팔> <시드> — 랩 부팅 800날 · T1912 관찰기
#   a = 끔 · s = seen(T1907 고침) · f = ㉱ seen + T1437_BUF_AT(기근 문 넷 뺀 일곱 자리) · g = ㉱′ seen + 훅 f30(기근 문 넷 = 종전 30)
#   a2 = 끔 + 저울 묶음 · s2 = ㉲ seen + 저울 묶음
#   la/lg = 뜬 세계(T1884 날 800 저장본 · 1,825날) ⓢ / ㉱′
A=$1; S=$2; cd /home/user/Mini; O=/root/t1912r; mkdir -p $O
OBS=/home/user/Mini/계측/T1912_2026-12-08/t1912-obs.cjs; HOOK=/home/user/Mini/계측/T1912_2026-12-08/t1912-hook.cjs
unset T1419_FOOD_NEED T1437_BUF_AT T1912_ARM T1545_JOB_SCALE T1152_MARKET T1152_ONLY T1152_POOL
NO="--require $OBS"; SCALE="T1545_JOB_SCALE=1 T1152_MARKET=1 T1152_ONLY=cal T1152_POOL=1"
case $A in
  s|ls) export T1419_FOOD_NEED=seen;;
  f) export T1419_FOOD_NEED=seen T1437_BUF_AT=ref,birth,mig,keep,switch,pace,depart;;
  g|lg) export T1419_FOOD_NEED=seen T1912_ARM=f30; NO="--require $HOOK $NO";;
  a2) export $SCALE;;
  s2) export T1419_FOOD_NEED=seen $SCALE;;
esac
if [ "${A#l}" = "$A" ]; then
  NODE_OPTIONS="$NO" T1912_META=$O/$A-$S.meta.json T1912_OUT=$O/$A-$S.json T1912_FROM=0 LAB_SEEDCACHE=/root/t1884w/seedcache-$S.json timeout 3600 node scripts/t17-metrics.js 800 $S > $O/$A-$S.log 2>&1
else
  NODE_OPTIONS="$NO" T1912_META=$O/$A-$S.meta.json T1912_OUT=$O/$A-$S.json T1420_EQ=1 T1420_ALLOW_STALE=1 T1420_LOAD=/root/t1884w/lab-hanbando-$S-d800.v8.gz \
  LAB_SEEDCACHE=/root/t1884w/seedcache-$S.json timeout 3600 node scripts/t17-metrics.js 1825 $S > $O/$A-$S.log 2>&1
fi
echo "rc=$? $(date +%T)" >> $O/$A-$S.log
