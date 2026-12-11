#!/bin/bash
# 사용: run.sh <팔 cs|cr|cw|c> <시드> [날 400]   (T2035 run.sh 꼴 · 모두 ⓒ = 저울 + ⓚ₂ · cs 돌 · cr 쌀 · cw 통나무 가짜 일)
arm=$1; seed=$2; days=${3:-400}; tag=$arm; [ "$days" != 400 ] && tag=$arm$days
cd /tmp/t1974/flip
export T2025_OUT=/tmp/t2039/obs-$tag T1999_OBS_OUT=/tmp/t2039/t04-$tag
export NODE_OPTIONS="--require /tmp/t2004/obs.cjs --require /tmp/t2039/obs4.cjs"
export T1545_JOB_SCALE=1 T1769_K_FOOD_MARG=1 T1769_BIRTH_IN_K=1 T1783_K_FIELD_FULL=1
FK=/tmp/t1974/flip/계측/T1857_2026-12-07/t1857-fake.cjs
case $arm in
  cs) export T1857_FAKE=6:광산1:stone:10 ;;
  cr) export T1857_FAKE=29:농촌3:rice:40 ;;
  cw) export T1857_FAKE=6:광산6:wood:100000 ;;
  c) ;;
esac
if [ -n "$T1857_FAKE" ]; then export T1857_LOG=/tmp/t2039/$tag-$seed.fake NODE_OPTIONS="$NODE_OPTIONS --require $FK"; fi
s0=$(date +%s)
node scripts/server-baseline-check.js 계측/서버기준선_2026-12-09_dry.json --vclock --plan $seed:$days --par 1 > /tmp/t2039/$tag-$seed.txt 2>&1
echo "rc=$? sec=$(( $(date +%s) - s0 ))" >> /tmp/t2039/$tag-$seed.txt
