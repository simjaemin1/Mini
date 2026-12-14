#!/bin/bash
/root/t2103/at2.sh 22:10:30 r2 /home/user/dist RUN_HOOK2=/root/t2176/t2176-hook.cjs RUN_CAP_MIN=100 RUN_CLOSES=4 RUN_AFTER2=200 LOC_ENV='{"T2176_SHM":"1"}'
mkdir -p /root/t2176/r2; cp /root/t2103/cur/*.jsonl /root/t2176/r2/ 2>/dev/null; cp /root/t2103/r2/bot.json /root/t2103/r2/ticks.json /root/t2103/r2/npm.log /root/t2176/r2/ 2>/dev/null
echo R1DONE > /root/t2176/r2.done
