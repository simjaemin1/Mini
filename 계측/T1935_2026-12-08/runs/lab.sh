#!/bin/bash
# lab.sh <seed> <arm off|on|fake> — 랩 날 800 저장본(T1885) → 365날
cd /tmp/w1935
sd=$1; a=$2; L=/tmp/t1885/save/lab-hanbando-$sd-d800.v8.gz; D=/tmp/t1935/n/lab; mkdir -p $D
E="T1420_EQ=1 T1420_LOAD=$L T1420_ALLOW_STALE=1 T1885_OBS=$D/$sd-$a.jsonl"
case $a in off) X="";; on) X="T1929_FAMINE_MF=1";; fake) X="T1885_FAKE=rice";; esac
rm -f $D/$sd-$a.jsonl; s=$(date +%s)
env -u T1929_FAMINE_MF $E $X node -r ./계측/T1885_2026-12-08/t1885-obs.cjs scripts/t17-metrics.js 365 $sd > $D/$sd-$a.log 2>&1
echo "EXIT $? $(( $(date +%s)-s ))s" >> $D/$sd-$a.log
