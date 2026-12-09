#!/bin/bash
# [T1967] 느린 망 판 줄 2 — 달력이 그 날이 아니면(calOk false) 무효로 따로 두고 다시(최대 3번). 앞 판이 아직 돌면 끝나길 기다린다.
cd "$(dirname "$0")"
while pgrep -f "t1967-run.js" >/dev/null; do sleep 5; done
for spec in "$@"; do
  IFS=: read name date first today run extra <<<"$spec"
  if [ -n "$extra" ]; then MODE="--full 0 --maxsec 560"; else MODE="--full 1 --maxsec 560"; fi
  for try in 1 2 3; do
    [ -f "runs/$name.jsonl" ] && { grep -q '"calOk":true' "runs/$name.jsonl" && break; mv "runs/$name.jsonl" "runs_invalid_${name}_try$try.jsonl.txt"; echo "$name 무효(calOk) try$try" >> PROGRESS.md; }
    s=$(date +%s)
    node t1967-run.js --date "$date" --first "$first" --today "$today" $MODE --run "$run" --jsonl "runs/$name.jsonl" $extra > "runs/$name.log" 2>&1
    echo "$name exit $? try$try $(date -u +%H:%M:%S) $(( $(date +%s) - s ))s" >> PROGRESS.md
    grep -q '"calOk":true' "runs/$name.jsonl" 2>/dev/null && break
    [ -f "runs/$name.jsonl" ] && { mv "runs/$name.jsonl" "runs_invalid_${name}_try$try.jsonl.txt"; echo "$name 무효(calOk) try$try" >> PROGRESS.md; }
  done
done
echo "drive2 끝 $(date -u +%H:%M:%S)" >> PROGRESS.md
