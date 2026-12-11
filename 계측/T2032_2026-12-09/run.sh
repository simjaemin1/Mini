#!/bin/bash
if [ "$2" = "42" ]; then echo "건너뜀(끊는 규칙: 1020 ⓑ 1866초 > 30분)" > /tmp/t2032/$1-$2.skip; exit 0; fi
# 사용: run.sh <팔 a|b|c> <시드>
arm=$1; seed=$2; cd /tmp/t1974/flip
export T2025_OUT=/tmp/t2032/obs-$arm T1999_OBS_OUT=/tmp/t2032/t04-$arm
export NODE_OPTIONS="--require /tmp/t2004/obs.cjs --require /tmp/t2032/obs3.cjs"
case $arm in
  a) export T717_FUEL_GATE=1 ;;
  b) export T1545_JOB_SCALE=1 ;;
  c) export T1545_JOB_SCALE=1 T1769_K_FOOD_MARG=1 T1769_BIRTH_IN_K=1 T1783_K_FIELD_FULL=1 ;;
  canon) ;;
esac
s0=$(date +%s)
node scripts/server-baseline-check.js 계측/서버기준선_2026-12-09_dry.json --vclock --plan $seed:400 --par 1 > /tmp/t2032/$arm-$seed.txt 2>&1
echo "rc=$? sec=$(( $(date +%s) - s0 ))" >> /tmp/t2032/$arm-$seed.txt
