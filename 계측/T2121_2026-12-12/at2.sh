#!/bin/bash
# at2.sh <HH:MM:SS UTC> <tag> <tree> <extra env...>
tgt=$(date -u -d "today $1" +%s); now=$(date -u +%s); [ $tgt -gt $now ] && sleep $((tgt-now))
cd /root/t2103 && rm -rf $2 && env RUN_HOOK2=/root/t2103/roads-hook.cjs "${@:4}" node run.js $3 $2 > $2.out 2>&1; echo "rc=$? launched=$1" >> $2.out
