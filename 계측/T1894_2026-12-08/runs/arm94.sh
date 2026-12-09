#!/bin/bash
# arm94.sh <seed> <arm> <saveday> <days>
cd /home/user/Mini
sd=$1; a=$2; sv=$3; n=$4; L=/tmp/t1885/save/lab-hanbando-$sd-d$sv.v8.gz; D=/tmp/t1894/runs; mkdir -p $D
tag=$sd-$a-d$sv
case $a in
  a) X="";;
  c) X="T1457_NO_K_DEATH=1 T1838_HEALTH_NO_DEL=1";;
  d) X="T1457_NO_K_DEATH=1 T1838_HEALTH_NO_DEL=1 T1769_BIRTH_IN_K=1";;
  e) X="T1769_BIRTH_IN_K=1";;
esac
rm -f $D/$tag.jsonl
s=$(date +%s)
env T1420_EQ=1 T1420_LOAD=$L T1894_OBS=$D/$tag.jsonl $X node -r ./계측/T1894_2026-12-08/t1894-obs.cjs scripts/t17-metrics.js $n $sd > $D/$tag.log 2>&1
echo "EXIT $? $(( $(date +%s)-s ))s" >> $D/$tag.log
