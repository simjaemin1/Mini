#!/bin/bash
# 0-가(8판 · 엔진 × 팔 × 두 판) + 0-나(크롬 · 팔 2 × 환경 2) — 한 판씩
cd /tmp/wt-t1553
S=/tmp/t1553-data/w1123.db; R=/tmp/t1553-data/res; T=계측/T1553_2026-12-03
export DISPLAY=:99
stop() { pkill -f "server/zone.js"; pkill -f "server/central.js"; sleep 3; }
for run in 1 2; do
  for cfg in "webkit off" "webkit on" "chrome off" "chrome on"; do
    set -- $cfg; s=$(date +%s)
    node $T/t1553-gate.js --mode walk --engine $1 --arm $2 --run $run --seed $S --out $R/gate-walk-$1-$2-$run.json > $R/gate-walk-$1-$2-$run.log 2>&1
    echo "walk $1 $2 run$run $(( $(date +%s)-s ))s" >> $R/times-gate.txt; stop
  done
done
for rule in 0 1; do
  for arm in off on; do
    s=$(date +%s)
    node $T/t1553-gate.js --mode ghost --engine chrome --arm $arm --rule $rule --seed $S --out $R/gate-ghost-chrome-$arm-rule$rule.json > $R/gate-ghost-chrome-$arm-rule$rule.log 2>&1
    echo "ghost chrome $arm rule$rule $(( $(date +%s)-s ))s" >> $R/times-gate.txt; stop
  done
done
echo ALLDONE >> $R/times-gate.txt
