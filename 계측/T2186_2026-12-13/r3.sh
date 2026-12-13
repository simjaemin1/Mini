#!/bin/bash
tgt=$(date -u -d "2026-12-13 00:10:30" +%s); now=$(date -u +%s); [ $tgt -gt $now ] && sleep $((tgt-now))
/root/t2103/at2.sh 00:00:00 r3 /home/user/dist RUN_HOOK2=/root/t2176/t2176-hook.cjs RUN_CAP_MIN=100 RUN_CLOSES=4 RUN_AFTER2=200 LOC_ENV='{"T2176_SHM":"1"}'
mkdir -p /root/t2176/r3; cp /root/t2103/cur/*.jsonl /root/t2176/r3/ 2>/dev/null; cp /root/t2103/r3/bot.json /root/t2103/r3/ticks.json /root/t2103/r3/npm.log /root/t2176/r3/ 2>/dev/null
echo DONE > /root/t2176/r3.done
