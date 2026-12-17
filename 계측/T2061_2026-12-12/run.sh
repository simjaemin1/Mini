#!/bin/bash
# 사용: run.sh <팔 kh|ck|c2> <시드> [날 400]  (T2056 run.sh 꼴 · 나무 = forest-tmp 끝 · 정본 = bandit)
# kh = 묶음 + T2061_SCALE_HOUSE_FIRST=1 · ck = 손잡이 미설정 정본(같음 확인 · 첫 날 수) · c2 = 정본 + T2061…=2
[ -f /tmp/t2061/STOP ] && { echo "멈춤 규칙(굶어 죽음)으로 안 돎" > /tmp/t2061/skip-$1-$2.txt; exit 0; }
arm=$1; seed=$2; days=${3:-400}; tag=$arm; [ "$days" != 400 ] && tag=$arm$days
cd /tmp/t1974/flip
[ "$(git rev-parse --short=9 HEAD)" = "$(cat /tmp/t2061/HEAD)" ] && [ -z "$(git status --porcelain -- sim server)" ] || { echo "나무가 고정 해시 아님" > /tmp/t2061/$tag-$seed.txt; echo "rc=9" >> /tmp/t2061/$tag-$seed.txt; exit 9; }
export T2025_OUT=/tmp/t2061/obs-$tag T1999_OBS_OUT=/tmp/t2061/t04-$tag T2061_HIT_OUT=/tmp/t2061/hit-$tag
export NODE_OPTIONS="--require /tmp/t2004/obs.cjs --require /tmp/t2056/obs5.cjs --require /tmp/t2061/hit.cjs"
K="T1545_JOB_SCALE=1 T1769_K_FOOD_MARG=1 T1769_BIRTH_IN_K=1 T1783_K_FIELD_FULL=1"
case $arm in
  kh) export $K T2061_SCALE_HOUSE_FIRST=1 ;;
  ck) unset T2061_SCALE_HOUSE_FIRST ;;
  c2) export T2061_SCALE_HOUSE_FIRST=2 ;;
esac
s0=$(date +%s)
node scripts/server-baseline-check.js 계측/서버기준선_2026-12-09_bandit.json --vclock --plan $seed:$days --par 1 > /tmp/t2061/$tag-$seed.txt 2>&1
rc=$?
echo "rc=$rc sec=$(( $(date +%s) - s0 ))" >> /tmp/t2061/$tag-$seed.txt
m=$(grep -o '/tmp/sbc-[A-Za-z0-9]*' /tmp/t2061/$tag-$seed.txt | head -1); [ -n "$m" ] && rm -f $m/*.db $m/*.db-wal $m/*.db-shm
