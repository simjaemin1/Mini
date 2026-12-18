#!/bin/bash
# 짐: 정본 판(1020 · 400날 · 가상 시계) 하나를 계속 되풀이 — stop 파일이 서면 끝
cd "$1"; i=0
while [ ! -f /home/user/r07/stop-load ]; do
  i=$((i+1)); D=/dev/shm/load$i; mkdir -p $D
  TMPDIR=$D T577_PORT_BASE=41000 timeout 3000 node scripts/server-baseline-check.js --make $D/x.json --days 400 --seeds 1020 --vclock --side off > /home/user/r07/load-$i.log 2>&1
  rm -rf $D
done
