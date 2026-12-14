#!/bin/bash
# 한 줄 = "이름|인자". 결과 runs/<이름>.jsonl 있으면 건너뜀(이어 돌리기). 한 번에 하나(고정 포트 3010/3020/3021).
cd /home/user/Mini-wb; D=계측/T1993_2026-12-09; export DISPLAY=:99 LIB_PORT_HOLD_MS=7200000
pgrep Xvfb >/dev/null || (Xvfb :99 -screen 0 1600x900x24 >/dev/null 2>&1 &)
while IFS='|' read -r n a; do
  [ -z "$n" ] && continue; [ -s $D/runs/$n.jsonl ] && continue
  node $D/t1947-run.js $a --jsonl $D/runs/$n.jsonl >> $D/runs.log 2>&1
  echo "$n $(date -u +%T)" >> $D/runs.done
done < $D/${1:-jobs.txt}
touch $D/jobs.alldone
