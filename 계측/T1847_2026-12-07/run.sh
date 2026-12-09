#!/bin/bash
# T1847 판틀 — T1844 판틀 + T1143_NO_DISSOLVE=0(픽스처 해체가 서게 · 두 팔 같음) · 관찰기 t1847-raid-obs
# 쓰기: bash 계측/T1847_2026-12-07/run.sh <off|on> <날> <포트띠>
ARM=$1; DAYS=${2:-60}; PB=${3:-41000}; R=/tmp/t1847; mkdir -p $R; rm -f $R/$ARM$DAYS.jsonl
EX=""; [ "$ARM" = on ] && EX="T1773_MARKET_LEAVE=1"
cd /home/user/wt
env $EX T1143_NO_DISSOLVE=0 T745_VCLOCK=1 NODE_OPTIONS="--require /home/user/wt/scripts/t745-vclock.js --require /home/user/wt/계측/T1847_2026-12-07/t1847-raid-obs.cjs" T1847_OUT=$R/$ARM$DAYS.jsonl \
  VILLAGE_NPC_CAP=Infinity VILLAGE_DAY_MS=6000 BANDIT_FIXTURE=dissolve BANDIT_MINDAY=1 T577_PORT_BASE=$PB \
  node scripts/t577-server-run.js $DAYS 1020 > $R/$ARM$DAYS.log 2>&1
echo "RC=$?" >> $R/$ARM$DAYS.log
