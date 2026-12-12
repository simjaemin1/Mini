#!/bin/bash
# 한 줄 = "인자|결과파일" (작업폴더 Mini-run · t1657-run.js). 진행은 jobs.pos.
O=/home/user/t1657; S=$(date +%s); export DISPLAY=${DISPLAY:-:99} LIB_PORT_HOLD_MS=7200000
touch $O/jobs.pos
while :; do
  n=$(cat $O/jobs.pos | wc -l); line=$(sed -n "$((n+1))p" $O/jobs.txt); [ -z "$line" ] && { echo ALLDONE; break; }
  [ $(( $(date +%s) - S )) -gt ${LIMIT:-450} ] && { echo "pos $n"; break; }
  IFS='|' read -r a f <<<"$line"
  (cd /home/user/Mini-run && node 계측/T1657_2026-12-05/t1657-run.js $a --jsonl $O/$f >> $O/jobs-log.txt 2>&1)
  echo "$line" >> $O/jobs.pos
done
