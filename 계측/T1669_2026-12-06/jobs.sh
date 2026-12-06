#!/bin/bash
O=/home/user/t1669-runs; S=$(date +%s); export DISPLAY=${DISPLAY:-:99} LIB_PORT_HOLD_MS=7200000
touch $O/jobs.pos
while :; do
  n=$(wc -l < $O/jobs.pos); line=$(sed -n "$((n+1))p" $O/jobs.txt); [ -z "$line" ] && { echo ALLDONE > $O/ALLDONE; break; }
  [ $(( $(date +%s) - S )) -gt ${LIMIT:-3000} ] && break
  IFS='|' read -r d a f <<<"$line"
  (cd /home/user/$d && timeout 400 node 계측/T1657_2026-12-05/t1657-run.js $a --jsonl $O/$f >> $O/jobs-log.txt 2>&1)
  echo "$line" >> $O/jobs.pos
done
