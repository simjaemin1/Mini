#!/bin/bash
# run.sh <팔> <시드> — T1938 랩 판(관찰기 t1938-obs) · 다 지금 기본(seen 켬 기본 · env T1419_FOOD_NEED 미설정)
#   부팅 800날: s = ⓢ · h = T1437_READS=house · m = mine · hm = house,mine
#   h2 · hm2 = h · hm + 훅 t1938-hook(계획 주거 줄의 빈 꼴 → 그 마을 원형 · T1938 §1)
#   뜬 세계(T1884 날 800 저장본 · 1,825날): ls · lh · lm · lhm · lf = ⓢ + 가짜 일(쌀 −40 한 번)
A=$1; S=$2; O=/root/t1938r; cd /home/user/Mini
unset T1419_FOOD_NEED T1437_READS T1437_BUF_AT T1912_FAKE T1938_STUB
case ${A#l} in h) export T1437_READS=house;; m) export T1437_READS=mine;; hm) export T1437_READS=house,mine;; h2) export T1437_READS=house T1938_STUB=1;; hm2) export T1437_READS=house,mine T1938_STUB=1;; f) export T1912_FAKE=ka;; esac
OBS=/home/user/Mini/계측/T1938_2026-12-08/t1938-obs.cjs; [ -n "$T1938_STUB" ] && OBS="/home/user/Mini/계측/T1938_2026-12-08/t1938-hook.cjs --require $OBS"; export T1938_META=$O/$A-$S.meta.json
if [ "${A#l}" = "$A" ]; then
  NODE_OPTIONS="--require $OBS" T1912_OUT=$O/$A-$S.json T1912_FROM=0 LAB_SEEDCACHE=/root/t1884w/seedcache-$S.json timeout 3500 node scripts/t17-metrics.js 800 $S > $O/$A-$S.log 2>&1
else
  NODE_OPTIONS="--require $OBS" T1912_OUT=$O/$A-$S.json T1420_EQ=1 T1420_ALLOW_STALE=1 T1420_LOAD=/root/t1884w/lab-hanbando-$S-d800.v8.gz LAB_SEEDCACHE=/root/t1884w/seedcache-$S.json timeout 3500 node scripts/t17-metrics.js 1825 $S > $O/$A-$S.log 2>&1
fi
echo "rc=$? $(date +%T)" >> $O/$A-$S.log
