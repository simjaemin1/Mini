#!/bin/bash
# T1874 라이브 꼴 60날(S16 T1864 ㉮ 판틀: T577_BODY=1 t577 · 몸 무제한 · 가상 시계) + 관찰기
# 쓰기: bash 계측/T1874_2026-12-08/run.sh <이름> <날> <포트띠> [env ...]
NAME=$1; DAYS=$2; PB=$3; shift 3; R=/tmp/t1874; mkdir -p $R; rm -f $R/$NAME.jsonl
cd /home/user/wt
env "$@" NODE_OPTIONS="--require /home/user/wt/scripts/t745-vclock.js --require /home/user/wt/계측/T1874_2026-12-08/t1874-obs.cjs" T1874_OUT=$R/$NAME.jsonl \
  T577_BODY=1 T577_PORT_BASE=$PB node scripts/t577-server-run.js $DAYS 1020 > $R/$NAME.log 2>&1
echo "RC=$?" >> $R/$NAME.log
