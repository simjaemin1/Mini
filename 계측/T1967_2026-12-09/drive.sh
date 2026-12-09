#!/bin/bash
# [T1967] 느린 망 판 줄 — 한 번에 하나. 쓰는 법: bash drive.sh <이름:날:first:today:run> ...
cd "$(dirname "$0")"
for spec in "$@"; do
  IFS=: read name date first today run <<<"$spec"
  [ -f "runs/$name.jsonl" ] && { echo "skip $name"; continue; }
  s=$(date +%s)
  node t1967-run.js --date "$date" --first "$first" --today "$today" --full 1 --maxsec 560 --run "$run" --jsonl "runs/$name.jsonl" > "runs/$name.log" 2>&1
  echo "$name exit $? $(date -u +%H:%M:%S) $(( $(date +%s) - s ))s" >> PROGRESS.md
done
echo "drive 끝 $(date -u +%H:%M:%S)" >> PROGRESS.md
