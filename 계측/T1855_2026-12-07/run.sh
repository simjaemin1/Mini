#!/bin/bash
# T1855 판틀 — T1851 판틀 그대로 + 관찰기 t1855-people(마을별 사람 장부)
# 쓰기: bash 계측/T1855_2026-12-07/run.sh <이름> <날> <포트띠> <fix|nofix> <시드> [env ...]
#   이름 머리 ka = 고침 켬 · 장 손님 끔 / kb = 고침 켬 · T1773_MARKET_LEAVE=1 / kc = 기본 세계(픽스처 없음)
NAME=$1; DAYS=$2; PB=$3; FX=$4; SEED=${5:-1020}; shift 5; R=/tmp/t1855; mkdir -p $R; rm -f $R/$NAME.jsonl $R/$NAME.pick.jsonl $R/$NAME.people.jsonl
FIXT=""; [ "$FX" = fix ] && FIXT="T1143_NO_DISSOLVE=0 BANDIT_FIXTURE=dissolve BANDIT_MINDAY=1"
cd /home/user/wt
env "$@" $FIXT T745_VCLOCK=1 NODE_OPTIONS="--require /home/user/wt/계측/T1855_2026-12-07/t1855-rngiso.cjs --require /home/user/wt/계측/T1849_2026-12-07/t1849-pick-hook.cjs --require /home/user/wt/scripts/t745-vclock.js --require /home/user/wt/계측/T1851_2026-12-07/t1851-obs.cjs --require /home/user/wt/계측/T1855_2026-12-07/t1855-people.cjs" T1847_OUT=$R/$NAME.jsonl T1849_OUT=$R/$NAME.pick.jsonl T1855_OUT=$R/$NAME.people.jsonl \
  VILLAGE_NPC_CAP=Infinity VILLAGE_DAY_MS=6000 T577_PORT_BASE=$PB \
  node scripts/t577-server-run.js $DAYS $SEED > $R/$NAME.log 2>&1
echo "RC=$?" >> $R/$NAME.log
