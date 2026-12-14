#!/bin/bash
# T2029 — k1000 → 1,100 한 팔(chainK.sh <Koff|Kon>) · 지금 코드(/home/user/Mini) · 끊기면 같은 줄로 다시(--resume 은 ck 에서)
H=/home/user/t2029; D=$1; L=$H/doneK.txt
python3 -c "import json,sys;sys.exit(0 if json.load(open('$H/$D/run/progress.json'))['done'] else 1)" && { echo "$D already" >> $L; exit 0; }
echo "$D start $(date +%H:%M:%S)" >> $L
cd /home/user/Mini
setsid node scripts/t1308-long-run.js --resume $H/$D/run >> $H/$D/run.out 2>&1 &
P=$!; last=$(cat $H/$D/run/ck/day)
while kill -0 $P 2>/dev/null; do sleep 20; d=$(cat $H/$D/run/ck/day 2>/dev/null); if [ -n "$d" ] && [ "$d" != "$last" ]; then last=$d; echo "$D ck $d $(date +%H:%M:%S)" >> $L; fi; done
wait $P; echo "$D rc=$? $(date +%H:%M:%S)" >> $L
