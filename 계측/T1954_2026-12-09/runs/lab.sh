#!/bin/bash
# lab.sh <seed> <off|df> — 랩 800날 + t1894-obs
cd /home/user/Mini; sd=$1; a=$2; D=/tmp/t1954/lab; X=""; [ "$a" = df ] && X="T1457_NO_K_DEATH=1 T1838_HEALTH_NO_DEL=1"
env -u T1457_NO_K_DEATH -u T1838_HEALTH_NO_DEL -u T1929_FAMINE_MF T1894_OBS=$D/$sd-$a.jsonl $X node -r ./계측/T1894_2026-12-08/t1894-obs.cjs scripts/t17-metrics.js 800 $sd > $D/$sd-$a.log 2>&1; echo "EXIT $?" >> $D/$sd-$a.log
