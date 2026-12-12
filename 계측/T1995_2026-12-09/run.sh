#!/bin/bash
# 랩 800날: <tag> <seed> [env...]
TAG=$1; SEED=$2; shift 2; cd /home/user/Mini; s=$(date +%s)
env T1815_FORGE_FIRE_ONCE=0 "$@" node scripts/t17-metrics.js 800 $SEED > /home/user/t1995/lab/$TAG.txt 2>&1
echo "done $? $(( $(date +%s)-s ))s" > /home/user/t1995/lab/$TAG.done
