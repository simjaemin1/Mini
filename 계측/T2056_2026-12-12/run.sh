#!/bin/bash
# 사용: run.sh <팔 k|kr|canon> <시드> [날 400]   (T2039 run.sh 꼴 · 나무 = land1140 dfa64ab32 · 정본 = 도적 켠 bandit)
# k = 묶음(저울 + ⓚ₂ · T2039 판틀 줄 그대로) · kr = 묶음 + 쌀 가짜 일 · canon = 도적 켠 정본(덧 첫 100날용)
arm=$1; seed=$2; days=${3:-400}; tag=$arm; [ "$days" != 400 ] && tag=$arm$days
cd /tmp/t1974/flip
[ "$(git rev-parse --short=9 HEAD)" = "dfa64ab32" ] || { echo "나무가 dfa64ab32 아님" > /tmp/t2056/$tag-$seed.txt; echo "rc=9" >> /tmp/t2056/$tag-$seed.txt; exit 9; }
export T2025_OUT=/tmp/t2056/obs-$tag T1999_OBS_OUT=/tmp/t2056/t04-$tag
export NODE_OPTIONS="--require /tmp/t2004/obs.cjs --require /tmp/t2056/obs5.cjs"
K="T1545_JOB_SCALE=1 T1769_K_FOOD_MARG=1 T1769_BIRTH_IN_K=1 T1783_K_FIELD_FULL=1"
FK=/tmp/t1974/flip/계측/T1857_2026-12-07/t1857-fake.cjs
case $arm in
  k) export $K ;;
  kr) export $K T1857_FAKE=29:농촌3:rice:40 ;;
  canon) ;;
esac
if [ -n "$T1857_FAKE" ]; then export T1857_LOG=/tmp/t2056/$tag-$seed.fake NODE_OPTIONS="$NODE_OPTIONS --require $FK"; fi
s0=$(date +%s)
node scripts/server-baseline-check.js 계측/서버기준선_2026-12-09_bandit.json --vclock --plan $seed:$days --par 1 > /tmp/t2056/$tag-$seed.txt 2>&1
rc=$?
echo "rc=$rc sec=$(( $(date +%s) - s0 ))" >> /tmp/t2056/$tag-$seed.txt
m=$(grep -o '/tmp/sbc-[A-Za-z0-9]*' /tmp/t2056/$tag-$seed.txt | head -1); [ -n "$m" ] && rm -f $m/*.db $m/*.db-wal $m/*.db-shm
