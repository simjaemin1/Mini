#!/bin/bash
# T1849 덧붙임 판틀 — 픽스처 없음 · 가상 시계 · 6초 하루 · 몸 무제한(T1844 판틀에서 픽스처만 뺌) · 관찰기 t1847-raid-obs(세계 줄)
# 쓰기: bash 계측/T1849_2026-12-07/run-seed.sh <off|on> <시드> <날> <포트띠>
ARM=$1; SEED=$2; DAYS=${3:-60}; PB=${4:-45000}; R=/tmp/t1849s; mkdir -p $R; rm -f $R/$ARM$SEED.jsonl
EX=""; [ "$ARM" = on ] && EX="T1773_MARKET_LEAVE=1"
cd /home/user/wt
env $EX T745_VCLOCK=1 NODE_OPTIONS="--require /home/user/wt/scripts/t745-vclock.js --require /home/user/wt/계측/T1847_2026-12-07/t1847-raid-obs.cjs" T1847_OUT=$R/$ARM$SEED.jsonl \
  VILLAGE_NPC_CAP=Infinity VILLAGE_DAY_MS=6000 T577_PORT_BASE=$PB \
  node scripts/t577-server-run.js $DAYS $SEED > $R/$ARM$SEED.log 2>&1
echo "RC=$?" >> $R/$ARM$SEED.log
