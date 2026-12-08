#!/bin/bash
# run.sh <팔> <시드> — T1919 랩 판(관찰기 t1919-obs = T1912 칸 + K 칸 셋)
#   부팅 800날: a = 끔 · n = seen(T1919 고침 · 이 가지) · o = seen(T1907 까지 · 고침 앞 worktree /root/wt1907 = b883a9b4a)
#   뜬 세계(T1884 날 800 저장본 · 1,825날 · 손잡이 다 끔): la = 끔 · ln = seen(T1919) · lf = 끔 + 가짜 일 하나(쌀 −40 · T1884 ka)
A=$1; S=$2; O=/root/t1919r; mkdir -p $O
OBS=/home/user/Mini/계측/T1919_2026-12-08/t1919-obs.cjs
R=/home/user/Mini; [ "$A" = o ] && R=/root/wt1907
cd $R
unset T1419_FOOD_NEED T1437_BUF_AT T1912_ARM T1912_FAKE T1545_JOB_SCALE T1152_MARKET T1152_ONLY T1152_POOL
case $A in n|o|ln) export T1419_FOOD_NEED=seen;; lf) export T1912_FAKE=ka;; esac
if [ "${A#l}" = "$A" ]; then
  NODE_OPTIONS="--require $OBS" T1912_OUT=$O/$A-$S.json T1912_FROM=0 LAB_SEEDCACHE=/root/t1884w/seedcache-$S.json timeout 3600 node scripts/t17-metrics.js 800 $S > $O/$A-$S.log 2>&1
else
  NODE_OPTIONS="--require $OBS" T1912_OUT=$O/$A-$S.json T1420_EQ=1 T1420_ALLOW_STALE=1 T1420_LOAD=/root/t1884w/lab-hanbando-$S-d800.v8.gz \
  LAB_SEEDCACHE=/root/t1884w/seedcache-$S.json timeout 3600 node scripts/t17-metrics.js 1825 $S > $O/$A-$S.log 2>&1
fi
echo "rc=$? $(date +%T)" >> $O/$A-$S.log
