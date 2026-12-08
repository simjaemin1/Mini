#!/bin/bash
# arm.sh <seed> <arm>
cd /home/user/Mini
sd=$1; a=$2; L=/tmp/t1885/save/lab-hanbando-$sd-d800.v8.gz; D=/tmp/t1885/runs; mkdir -p $D
E="T1420_EQ=1 T1420_LOAD=$L T1885_OBS=$D/$sd-$a.jsonl"
case $a in
  a) X="";;
  b) X="T1457_NO_K_DEATH=1";;
  c) X="T1457_NO_K_DEATH=1 T1838_HEALTH_NO_DEL=1";;
  ma) X="T1885_FAKE=rice";;
  mb) X="T1885_FAKE=old";;
esac
if [ -e $D/$sd-$a.claimed ]; then exit 0; fi; touch $D/$sd-$a.claimed
rm -f $D/$sd-$a.jsonl
s=$(date +%s)
env $E $X node -r ./계측/T1885_2026-12-08/t1885-obs.cjs scripts/t17-metrics.js 1825 $sd > $D/$sd-$a.log 2>&1
echo "EXIT $? $(( $(date +%s)-s ))s" >> $D/$sd-$a.log
