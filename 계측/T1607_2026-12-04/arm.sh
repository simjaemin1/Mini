#!/bin/bash
# usage: arm.sh <name>   (200 날 · 시드 1020 · 빨리 감은 시계 · T1589 탐침만)
R=/tmp/claude-0/t1607; cd /home/claude/mini
CLK="T1316_BODY_CLOCK=1,T1316_SUBSTEP=1,T1326_HUNT_CLOCK=1,T1351_MINE_CLOCK=1,VILLAGE_NPC_CAP=Infinity"
HUNT="T1195_HUNT_REAL=1,T1331_BEAST_BODY=1,T1393_HUNT_CHASE=1"
FARM="T1243_FARM_ON=1"
case $1 in base) E="$CLK";; farm) E="$CLK,$FARM";; hunt) E="$CLK,$HUNT";; both) E="$CLK,$FARM,$HUNT";; esac
mkdir -p $R/arm-$1
T1589_PROBE=$R/arm-$1/p89 NODE_OPTIONS="--require /home/claude/mini/scripts/lib-t1589-probe.js" node scripts/t1331-run.js $R/arm-$1 arm hanbando 1020 200 --env "$E" > $R/arm-$1.out 2>&1
echo done > $R/arm-$1/DONE
