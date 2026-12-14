#!/bin/bash
cd /home/user/Mini-wb; D=계측/T2020_2026-12-09; export DISPLAY=:99 LIB_PORT_HOLD_MS=7200000
while [ ! -f $D/chain2.done ]; do sleep 15; done
P=$D/PROGRESS.md
PROBE_N=15 PROBE_OUT=$D/probe1 node $D/lack-probe.js > $D/probe1.log 2>&1; echo "[chain3] probe1 끝 $(date -u +%H:%M)" >> $P
node $D/corner/t1582-corner.js --engine chrome --arm on --seed /home/user/t1643/empty.db --out $D/corner/out/cbig_on_r1.json --settle 40 --pre 0 --env '{"T1125_BIG":"8192"}' > $D/corner/out/cbig_on_r1.log 2>&1; echo "corner cbig $(date -u +%T)" >> $D/corner/done.txt
mkdir -p $D/shots
for a in 0 1; do node $D/t2020-run.js --date 12/15 --wb $a --run 1 --shot $D/shots --shotat 6,12,18,22,30,40 --swapwait 1 --jsonl $D/runs/shot_wb${a}_1215.jsonl >> $D/runs.log 2>&1; done
echo "[chain3] 첫화면 그림 끝 $(date -u +%H:%M)" >> $P
for a in off on; do node $D/corner/t1582-corner.js --engine chrome --arm $a --seed /home/user/t1643/empty.db --out $D/corner/out/cshot_${a}.json --settle 20 --pre 0 --shotdir $D/shots/corner --shotv 농촌5,농촌17 > $D/corner/out/cshot_${a}.log 2>&1; done
echo "[chain3] 코너 그림 끝 $(date -u +%H:%M)" >> $P
touch $D/chain3.done
