#!/bin/bash
# 한 줄 = "작업폴더|인자|결과파일". 진행은 jobs.pos. 540초가 넘으면 다음 판을 안 띄우고 멈춘다.
O=/home/user/t1643; S=$(date +%s); export DISPLAY=${DISPLAY:-:99} LIB_PORT_HOLD_MS=7200000
touch $O/jobs.pos
while :; do
  n=$(cat $O/jobs.pos | wc -l); line=$(sed -n "$((n+1))p" $O/jobs.txt); [ -z "$line" ] && { echo ALLDONE; break; }
  [ $(( $(date +%s) - S )) -gt ${LIMIT:-450} ] && { echo "pos $n"; break; }
  IFS='|' read -r d a f <<<"$line"
  (cd $d && node 계측/T1643_2026-12-05/t1643-run.js $a --jsonl $O/$f >> $O/jobs-log.txt 2>&1)
  echo "$line" >> $O/jobs.pos
done
