#!/bin/bash
/root/t2103/at2.sh 20:34:30 r1 /home/user/dist RUN_HOOK2=/root/t2176/t2176-hook.cjs RUN_CAP_MIN=100 RUN_CLOSES=4 RUN_AFTER2=200
mkdir -p /root/t2176/r1; cp /root/t2103/cur/*.jsonl /root/t2176/r1/ 2>/dev/null; cp /root/t2103/r1/bot.json /root/t2103/r1/ticks.json /root/t2103/r1/npm.log /root/t2176/r1/ 2>/dev/null
echo R1DONE > /root/t2176/r1.done
