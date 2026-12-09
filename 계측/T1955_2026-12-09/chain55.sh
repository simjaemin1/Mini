#!/bin/bash
cd /tmp/t1955wt
echo "K12 start $(date +%H:%M:%S)" >> /home/user/t1936/done55.txt
setsid env NODE_PATH=node_modules node scripts/t1308-long-run.js --resume /home/user/t1936/K12/run > /home/user/t1936/K12/run.out 2>&1 &
P=$!; S=0
while kill -0 $P 2>/dev/null && [ $S -lt ${CAP:-9000} ]; do sleep 15; S=$((S+15)); done
if kill -0 $P 2>/dev/null; then kill -9 -- -$P; echo "K12 KILLED150 $(date +%H:%M:%S)" >> /home/user/t1936/done55.txt; else wait $P; echo "K12 rc=$? $(date +%H:%M:%S)" >> /home/user/t1936/done55.txt; fi
