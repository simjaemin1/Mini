#!/bin/bash
# rc.sh <tag> <tree> <src db> <LOC_ENV json>
cd /root/t2103 && rm -rf $1 && env RUN_HOOK2=${HOOK:-/root/t2176/t2176-hook.cjs} RUN_CAP_MIN=20 RUN_CLOSES=4 RUN_AFTER2=200 LOC_ENV="$4" node run.js $2 $1 $3 > $1.out 2>&1; echo "rc=$?" >> $1.out
mkdir -p /root/t2176/$1; cp /root/t2103/cur/*.jsonl /root/t2176/$1/ 2>/dev/null; cp /root/t2103/$1/bot.json /root/t2103/$1/ticks.json /root/t2103/$1/npm.log /root/t2176/$1/ 2>/dev/null
echo DONE > /root/t2176/$1.done
