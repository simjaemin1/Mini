#!/bin/bash
# lab.sh <seed> <arm off|d>
cd /home/user/Mini
sd=$1; a=$2; D=/tmp/t1906/lab
X=""; [ "$a" = d ] && X="T1457_NO_K_DEATH=1 T1838_HEALTH_NO_DEL=1 T1769_BIRTH_IN_K=1"
s=$(date +%s)
env T1894_OBS=$D/$sd-$a.jsonl $X node -r ./계측/T1894_2026-12-08/t1894-obs.cjs scripts/t17-metrics.js 800 $sd > $D/$sd-$a.log 2>&1
echo "EXIT $? $(( $(date +%s)-s ))s" >> $D/$sd-$a.log
