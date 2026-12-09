#!/bin/bash
# lab.sh <seed> — T1968 랩 800날 ⓓᶠ 셋 + t1894-obs
cd /tmp/w1958; sd=$1; D=/tmp/t1968/lab
env -u T1929_FAMINE_MF T1457_NO_K_DEATH=1 T1838_HEALTH_NO_DEL=1 T1769_BIRTH_IN_K=1 T1894_OBS=$D/$sd-df3.jsonl node -r ./계측/T1894_2026-12-08/t1894-obs.cjs scripts/t17-metrics.js 800 $sd > $D/$sd-df3.log 2>&1; echo "EXIT $?" >> $D/$sd-df3.log
