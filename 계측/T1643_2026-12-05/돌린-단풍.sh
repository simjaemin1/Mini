#!/bin/bash
# T1643 단풍 묶음 — 팔 넷(wb0l0 · wb1l0 · wb0l1 · wb1l1 = 첫 묶음 끔/켬 × 단풍 끔/켬) × 크롬 20판(느린 망 42.5 KB/s) + 빠른 망(중계 없음) 3판씩. 전부 가을 한가운데 날(t1643-run-leaf.js 설명 참조).
#   포트 3010/3020/3021 은 제품 설정이 박아 못 옮긴다 → 첫 묶음(돌린-전체.sh)의 done 이 생길 때까지 60초마다 기다렸다 시작한다.
#   시작하면 먼저 스모크 4판(팔 하나씩 · 느린 망)을 leaf-smoke.jsonl 에 돌려 본다(도구가 처음 도는 것이라) — 본 묶음은 그대로 이어서 간다. 결과 leaf.jsonl · 로그 leaf-log.txt · 끝 표지 leaf-done.
O=/home/user/t1643; mkdir -p $O
while [ ! -f $O/done ]; do sleep 60; done
cd /home/user/Mini-leaf || exit 1
export DISPLAY=${DISPLAY:-:99} LIB_PORT_HOLD_MS=7200000
T=계측/T1643_2026-12-05/t1643-run-leaf.js
date -u +%FT%TZ > $O/leaf-start
for arm in wb0l0 wb1l0 wb0l1 wb1l1; do
  node $T --engine chrome --arm $arm --run 0 --kbps 42.5 --jsonl $O/leaf-smoke.jsonl >> $O/leaf-log.txt 2>&1
done
for rep in $(seq 1 20); do for arm in wb0l0 wb1l0 wb0l1 wb1l1; do
  node $T --engine chrome --arm $arm --run $rep --kbps 42.5 --jsonl $O/leaf.jsonl >> $O/leaf-log.txt 2>&1
done; done
for rep in 1 2 3; do for arm in wb0l0 wb1l0 wb0l1 wb1l1; do
  node $T --engine chrome --arm $arm --run $rep --kbps 0 --jsonl $O/leaf.jsonl >> $O/leaf-log.txt 2>&1
done; done
date -u +%FT%TZ > $O/leaf-done
