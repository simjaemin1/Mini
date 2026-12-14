#!/bin/bash
cd /home/user/Mini
for S in 1020 7 42; do s=$(date +%s); env T1815_FORGE_FIRE_ONCE=0 T1769_K_FOOD_MARG=1 T1769_BIRTH_IN_K=1 T1783_K_FIELD_FULL=1 node scripts/t17-metrics.js 800 $S > /home/user/t2028/lab/k-$S.txt 2>&1; echo "done $? $(( $(date +%s)-s ))s" > /home/user/t2028/lab/k-$S.done; done
