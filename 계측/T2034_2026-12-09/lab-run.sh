#!/bin/bash
cd /home/user/Mini
for S in 1020 7 42; do s=$(date +%s); env T1815_FORGE_FIRE_ONCE=0 node scripts/t17-metrics.js 800 $S > /home/user/t2034/lab/on-$S.txt 2>&1; echo "done $? $(( $(date +%s)-s ))s" > /home/user/t2034/lab/on-$S.done; done
