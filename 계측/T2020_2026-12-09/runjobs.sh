#!/bin/bash
cd /home/user/Mini-wb; D=계측/T2020_2026-12-09; export DISPLAY=:99 LIB_PORT_HOLD_MS=7200000
pgrep Xvfb >/dev/null || (Xvfb :99 -screen 0 1600x900x24 >/dev/null 2>&1 &)
while IFS='|' read -r n a; do
  [ -z "$n" ] && continue; [ -s $D/runs/$n.jsonl ] && continue
  node 계측/T1993_2026-12-09/t1947-run.js $a --jsonl $D/runs/$n.jsonl >> $D/runs.log 2>&1
  echo "$n $(date -u +%T)" >> $D/runs.done
done < $D/${1:-jobs.txt}
touch $D/jobs.alldone
