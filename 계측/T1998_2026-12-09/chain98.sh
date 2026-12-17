#!/bin/bash
# T1998 — food(KD8) 다음 끔(K18) · 한 번에 하나 · 상자 재시작이면 다시 띄우면 남은 팔 · 남은 마디부터
H=/home/user/t1936; L=$H/done98.txt; G=/home/user/Mini/계측/T1998_2026-12-09
for D in KD8 K18; do
  if python3 -c "import json,sys;sys.exit(0 if json.load(open('$H/$D/run/progress.json'))['done'] else 1)"; then continue; fi
  echo "$D start $(date +%H:%M:%S)" >> $L
  cd /tmp/t1955wt
  setsid env NODE_PATH=node_modules node scripts/t1308-long-run.js --resume $H/$D/run >> $H/$D/run.out 2>&1 &
  P=$!; last=$(cat $H/$D/run/ck/day)
  while kill -0 $P 2>/dev/null; do
    sleep 20; d=$(cat $H/$D/run/ck/day 2>/dev/null)
    if [ -n "$d" ] && [ "$d" != "$last" ]; then last=$d; python3 -I $G/price98.py $H/$D/run/ck/w.db $d >> $H/$D/obs/prices.jsonl; echo "$D ck $d $(date +%H:%M:%S)" >> $L; fi
  done
  wait $P; rc=$?
  python3 -I $G/price98.py $H/$D/run/w.db 1300 >> $H/$D/obs/prices.jsonl
  echo "$D rc=$rc $(date +%H:%M:%S)" >> $L
done
echo ALLDONE >> $L
