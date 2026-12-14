#!/bin/bash
cd /home/user/Mini; s=$(date +%s)
env T1815_FORGE_FIRE_ONCE=0 T1964_DRY_LAND=0 node scripts/server-baseline-check.js 계측/서버기준선_2026-12-09_road.json --vclock --plan 1020:400 > /home/user/t2000/z0-1020.txt 2>&1
echo "done $? $(( $(date +%s)-s ))s" > /home/user/t2000/z0-1020.done
