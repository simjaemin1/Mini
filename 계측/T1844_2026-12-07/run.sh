#!/bin/bash
# T1844 판틀 — T1039 픽스처 · 1020 · 가상 시계 · 관찰기 t1844-raid-obs · 팔: off | on (on = T1773_MARKET_LEAVE=1)
# 쓰기: bash 계측/T1844_2026-12-07/run.sh <팔> <날> <포트띠>
ARM=$1; DAYS=${2:-60}; PB=${3:-41000}; R=/tmp/t1844; mkdir -p $R; rm -f $R/$ARM.jsonl
EX=""; [ "$ARM" = on ] && EX="T1773_MARKET_LEAVE=1"
cd /home/user/wt
env $EX T745_VCLOCK=1 NODE_OPTIONS="--require /home/user/wt/scripts/t745-vclock.js --require /home/user/wt/계측/T1844_2026-12-07/t1844-raid-obs.cjs" T1844_OUT=$R/$ARM.jsonl \
  VILLAGE_NPC_CAP=Infinity VILLAGE_DAY_MS=6000 BANDIT_FIXTURE=dissolve BANDIT_MINDAY=1 T577_PORT_BASE=$PB \
  node scripts/t577-server-run.js $DAYS 1020 > $R/$ARM.log 2>&1
echo "RC=$?" >> $R/$ARM.log
