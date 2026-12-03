#!/bin/bash
O=/home/user/t1583-out/r2; cd /home/user/t1583; S=scripts/server-baseline-check.js
mk(){ s=$(date +%s); node $S --make $O/off-$1.json --days 730 --seeds $1 --vclock --par 1 > $O/off-$1.log 2>&1; echo "off-$1 rc=$? wall=$(( $(date +%s)-s ))" >> $O/prog.log; }
on(){ s=$(date +%s); T1498_AWAKE=3 node $S $O/off-$1.json --days 730 --seeds $1 --vclock --par 1 > $O/on-$1.log 2>&1; echo "on-$1 rc=$? wall=$(( $(date +%s)-s ))" >> $O/prog.log; }
echo "start $(date -u +%T)" > $O/prog.log
mk 1020 & mk 7 & wait
on 1020 & mk 42 & wait
on 7 & on 42 & wait
echo "end $(date -u +%T)" >> $O/prog.log; touch $O/done
