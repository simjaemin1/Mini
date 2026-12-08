#!/bin/bash
# T1857 판틀 — T1855 판틀(T1851 ㉰ · 기본 세계 · 가상 시계) + 가짜 약탈 한 번(t1857-fake · T1857_FAKE="날:마을:품목:양")
# 쓰기: bash 계측/T1857_2026-12-07/run.sh <이름> <날> <포트띠> <시드> <가짜> [env ...]
NAME=$1; DAYS=$2; PB=$3; SEED=$4; FAKE=$5; shift 5; R=/tmp/t1857; mkdir -p $R; rm -f $R/$NAME.*
cd /home/user/wt
env "$@" T745_VCLOCK=1 T1857_FAKE="$FAKE" T1857_LOG=$R/$NAME.fake.jsonl NODE_OPTIONS="--require /home/user/wt/계측/T1855_2026-12-07/t1855-rngiso.cjs --require /home/user/wt/계측/T1849_2026-12-07/t1849-pick-hook.cjs --require /home/user/wt/scripts/t745-vclock.js --require /home/user/wt/계측/T1851_2026-12-07/t1851-obs.cjs --require /home/user/wt/계측/T1855_2026-12-07/t1855-people.cjs --require /home/user/wt/계측/T1857_2026-12-07/t1857-fake.cjs" T1847_OUT=$R/$NAME.jsonl T1849_OUT=$R/$NAME.pick.jsonl T1855_OUT=$R/$NAME.people.jsonl \
  VILLAGE_NPC_CAP=Infinity VILLAGE_DAY_MS=6000 T577_PORT_BASE=$PB \
  node scripts/t577-server-run.js $DAYS $SEED > $R/$NAME.log 2>&1
echo "RC=$?" >> $R/$NAME.log
