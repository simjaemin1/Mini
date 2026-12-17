#!/bin/bash
# 사용: run.sh <팔 b|c|cs> <시드> [날 400]   (T2032 run.sh 꼴 · cs = ⓒ + 돌 가짜 일 날 6 광산1 돌 10)
arm=$1; seed=$2; days=${3:-400}; tag=$arm; [ "$days" != 400 ] && tag=$arm$days
cd /tmp/t1974/flip
export T2025_OUT=/tmp/t2035/obs-$tag T1999_OBS_OUT=/tmp/t2035/t04-$tag
export NODE_OPTIONS="--require /tmp/t2004/obs.cjs --require /tmp/t2032/obs3.cjs"
K2="T1769_K_FOOD_MARG=1 T1769_BIRTH_IN_K=1 T1783_K_FIELD_FULL=1"
case $arm in
  b) export T1545_JOB_SCALE=1 ;;
  c) export T1545_JOB_SCALE=1 $K2 ;;
  cs) export T1545_JOB_SCALE=1 $K2 T1857_FAKE=6:광산1:stone:10 T1857_LOG=/tmp/t2035/cs-$seed.fake
      export NODE_OPTIONS="$NODE_OPTIONS --require /tmp/t1974/flip/계측/T1857_2026-12-07/t1857-fake.cjs" ;;
esac
s0=$(date +%s)
node scripts/server-baseline-check.js 계측/서버기준선_2026-12-09_dry.json --vclock --plan $seed:$days --par 1 > /tmp/t2035/$tag-$seed.txt 2>&1
echo "rc=$? sec=$(( $(date +%s) - s0 ))" >> /tmp/t2035/$tag-$seed.txt
