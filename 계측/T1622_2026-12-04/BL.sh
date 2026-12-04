#!/bin/sh
# T1622 덧붙임 — 권고 값을 켠 채 서버 기준선(11-18 정본) 1020:400 한 번. Q.done 뒤 · 전쟁 판 앞(같이 돌면 OOM).
cd "$(dirname "$0")" || exit 1
while [ ! -f Q.done ]; do sleep 60; done
R=/home/claude/durango-mini
T1462_MORALE=self,nodesp,wound,nocommit,instant,breaknow T1549_FIGHT_LEN=k=0.45 \
  node "$R/scripts/server-baseline-check.js" "$R/계측/서버기준선_2026-11-18.json" --vclock --plan 1020:400 > BL_rec.out 2>&1
echo "rc=$?" >> BL_rec.out
touch BL.done
