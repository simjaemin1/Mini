#!/bin/bash
# T1879 라이브 꼴 마디 판(T1864 ㉮ = T1874 판틀을 t1308 마디 러너로) + 가벼운 관찰기
# 쓰기: bash 계측/T1879_2026-12-08/run.sh <이름> <날> <t1308 옵션 …>   예) run.sh long 600 --every 60 · run.sh cut 40 --cuts 20
#   잇기: node scripts/t1308-long-run.js --resume /home/user/t1879/<이름>  (env 는 progress.json 에 있다)
NAME=$1; DAYS=$2; shift 2; R=/home/user/t1879; mkdir -p $R
cd /home/user/wt
T1879_OUT=$R/$NAME.jsonl NODE_OPTIONS="--require /home/user/wt/계측/T1879_2026-12-08/t1879-obs.cjs" T577_BODY=1 \
  node scripts/t1308-long-run.js $DAYS 1020 --dir $R/$NAME --tag $NAME "$@" > $R/$NAME.runner.log 2>&1
echo "RC=$?" >> $R/$NAME.runner.log
