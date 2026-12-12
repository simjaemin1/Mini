#!/bin/bash
# T1643 전체 — 팔 wb0(첫 묶음 끔) · wb1(켬) × 크롬 20판(느린 망 42.5 KB/s) + 빠른 망(중계 없음) 3판씩. 한 번에 한 판(포트 3010/3020/3021 고정 — 상자 하나에 세계 하나).
#   단풍 팔(T1629_LEAF_SEASON)은 판 전용 합침이 scripts/ci-class.json 충돌이라 빠졌다 — 합치면 `--env T1629_LEAF_SEASON=0` 팔을 이 줄에 더하면 된다.
#   웹킷은 이 상자에 없다(MiniBrowser · WebKitWebDriver 없음).
cd /home/user/Mini || exit 1
O=/home/user/t1643; mkdir -p $O; export DISPLAY=${DISPLAY:-:99} LIB_PORT_HOLD_MS=7200000
T=계측/T1643_2026-12-05/t1643-run.js
for rep in $(seq 1 20); do for arm in wb0 wb1; do
  node $T --engine chrome --arm $arm --run $rep --kbps 42.5 --jsonl $O/runs.jsonl >> $O/log.txt 2>&1
done; done
for rep in 1 2 3; do for arm in wb0 wb1; do
  node $T --engine chrome --arm $arm --run $rep --kbps 0 --jsonl $O/runs.jsonl >> $O/log.txt 2>&1
done; done
date -u +%FT%TZ > $O/done
