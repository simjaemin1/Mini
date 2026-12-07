#!/bin/bash
# T1862 판틀 — T1857 판틀(T1851 ㉰ · 기본 세계 · 가상 시계) + t1862-slack-hook(맨 앞) + t1862 사람 관찰기(T1860 + feN · slack · built · cells)
# 쓰기: bash 계측/T1862_2026-12-07/run.sh <이름> <날> <포트띠> <시드> <가짜|-> [env ...]   (T1862_SLACK_LIN=1 = 계측 팔)
NAME=$1; DAYS=$2; PB=$3; SEED=$4; FAKE=$5; shift 5; R=/tmp/t1862; mkdir -p $R; rm -f $R/$NAME.*
[ "$FAKE" = "-" ] && FAKE=""
cd /home/user/wt
H=/home/user/wt/계측
env "$@" T745_VCLOCK=1 T1857_FAKE="$FAKE" T1857_LOG=$R/$NAME.fake.jsonl T1862_HOOKLOG=$R/$NAME.hook.jsonl NODE_OPTIONS="--require $H/T1862_2026-12-07/t1862-slack-hook.cjs --require $H/T1855_2026-12-07/t1855-rngiso.cjs --require $H/T1849_2026-12-07/t1849-pick-hook.cjs --require /home/user/wt/scripts/t745-vclock.js --require $H/T1851_2026-12-07/t1851-obs.cjs --require $H/T1862_2026-12-07/t1862-people.cjs --require $H/T1857_2026-12-07/t1857-fake.cjs" T1847_OUT=$R/$NAME.jsonl T1849_OUT=$R/$NAME.pick.jsonl T1855_OUT=$R/$NAME.people.jsonl \
  VILLAGE_NPC_CAP=Infinity VILLAGE_DAY_MS=6000 T577_PORT_BASE=$PB \
  node scripts/t577-server-run.js $DAYS $SEED > $R/$NAME.log 2>&1
echo "RC=$?" >> $R/$NAME.log
