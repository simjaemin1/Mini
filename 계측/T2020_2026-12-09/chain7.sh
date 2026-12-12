#!/bin/bash
cd /home/user/Mini-wb; D=계측/T2020_2026-12-09; P=$D/PROGRESS.md; export DISPLAY=:99 LIB_PORT_HOLD_MS=7200000
for a in 0 1; do
  node $D/t2020-run.js --date 10/31 --wb $a --run 1 --full 1 --greetwait 600 --jsonl $D/runs/full_wb${a}_1031.jsonl >> $D/runs.log 2>&1
  echo "[chain7] full wb=$a 끝 $(date -u +%H:%M)" >> $P
done
touch $D/chain7.done
