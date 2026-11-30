#!/bin/bash
# T1535 봇 판 스물 — 판마다 시드 · 마을(k 돌림) · 밤 봇이 거둘 종류(덤불 · 바위 · 약초 돌림) · 자리(앞 열 판 = 한가운데에서 가장 먼 것 · 뒤 열 판 = 가운데 거리) · 날(2 · 3 돌림)
#   운영 하루 24분 · 가상 시계 · 몸 전부 · 마을 VMAX(기본 10)
# 쓰는 법: bash 계측/T1535_2026-11-30/도구/night20.sh <밖 폴더> [판 수=20] [날=6] [마을 수=10]
#   (첫 묶음 = 마을 셋 · 종류 · 자리 · 날 고정 — 세 판이 되풀이됐다: `표/봇스무판_첫묶음.md`)
set -u
OUTD=${1:?밖 폴더}; N=${2:-20}; DAYS=${3:-6}; VMAX=${4:-10}
ROOT=$(cd "$(dirname "$0")/../../.." && pwd)
mkdir -p "$OUTD"
cd "$ROOT"
KINDS=(berry_bush rock herb)
for k in $(seq 0 $((N-1))); do
  seed=$((1020 + k)); d="$OUTD/k$k"; mkdir -p "$d"
  kind=${KINDS[$((k % 3))]}; pos=$([ $k -lt 10 ] && echo far || echo mid); d0=$((2 + k % 2))
  echo "{\"d0\":$d0,\"k\":$k,\"af\":0.9,\"kind\":\"$kind\",\"pos\":\"$pos\"}" > "$d/cfg.json"
  s=$(date +%s)
  NODE_OPTIONS="--require $ROOT/scripts/t745-vclock.js --require $ROOT/scripts/t1535-night-probe.js" T577_BODY=1 T1447_PERSON_GRUDGE=1 VILLAGE_MAX=$VMAX \
    T1535_NIGHT_OUT="$d/out.json" T1535_NIGHT_CFG="$d/cfg.json" T577_DIR="$d/run" T577_PAR=1 timeout 1800 node scripts/t577-server-run.js $DAYS $seed > "$d/log.txt" 2>&1
  echo "k=$k seed=$seed rc=$? $(( $(date +%s) - s ))s" >> "$OUTD/progress.txt"
  rm -rf "$d/run"/*.db "$d/run"/*.db-wal "$d/run"/*.db-shm 2>/dev/null
done
echo done > "$OUTD/done"
