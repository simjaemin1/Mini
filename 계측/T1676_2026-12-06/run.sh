#!/bin/sh
# 사용: sh run.sh  (runs.tgz 를 /tmp/t1676runs 에 풀어 둔 뒤) — 표 table1.md 를 다시 만든다. 서버 판 0.
D=$(dirname "$0"); W=$D/../T1659_2026-12-05/water.json; E=/tmp/t1676runs/eat-r-1020.json; S=/tmp/t1676s; mkdir -p $S /tmp/t1676runs
[ -f $E ] || tar xzf $D/../T1659_2026-12-05/runs.tgz -C /tmp/t1676runs
run() { node $D/t1676-sim.js $W $E $S/$1.json "$2" >/dev/null; }
run base '{}'; run h0295 '{"hStar":0.295}'; run h368 '{"hStar":3.68}'; run kgh368 '{"kgH":3.68}'; run nx2 '{"nMul":2}'; run kgf1 '{"kgF":1.0}'; run y100 '{"years":100}'
for h in 0.3 0.5 0.7 1.0 1.5 2.0 3.0; do run hs$h "{\"hStar\":$h,\"variants\":[\"B\"],\"years\":40}"; done
node $D/t1676-table.js $S/base.json $S $D/table1.md
